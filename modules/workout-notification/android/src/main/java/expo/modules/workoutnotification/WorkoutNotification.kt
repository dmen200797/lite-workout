package expo.modules.workoutnotification

import android.app.ActivityManager
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.database.sqlite.SQLiteDatabase
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray
import java.io.File

// Thông báo thường trực của buổi tập, có đồng hồ do hệ thống tự chạy từng giây (Chronometer).
// Đang nghỉ: đếm ngược tới giờ hết nghỉ, nút −15 giây, +15 giây, Bỏ qua. Không nghỉ: đếm lên từ giờ bắt đầu buổi, nút "Xong set".
// JS tính sẵn chuỗi set sẽ tích (steps, xem notifySteps.ts); trạng thái lưu trong SharedPreferences để các BroadcastReceiver đọc lại.
// App đang chạy thì nút chuyển cho JS ghi bằng expo-sqlite; app đã bị đóng thì Kotlin ghi thẳng vào SQLite.
// Không bao giờ ghi bằng SQLite của Android khi expo-sqlite đang mở file: hai bản SQLite trong cùng tiến trình
// làm hỏng khóa file WAL (sqlite.org/howtocorrupt.html, mục 2.2.3) và JS không thấy dữ liệu mới.
object WorkoutNotification {
  // Trùng kênh "workout" và "rest" mà JS tạo bằng expo-notifications (tên, mức quan trọng và kiểu rung do JS đặt).
  private const val CHANNEL = "workout"
  private const val REST_CHANNEL = "rest"
  const val TAG = "lite-workout"
  private const val ID = 1
  const val REST_ID = 2
  private const val PREFS = "workout-notification"
  private const val LOG = "WorkoutNotification"
  const val ACTION_DONE = "expo.modules.workoutnotification.DONE"
  const val ACTION_MINUS = "expo.modules.workoutnotification.MINUS"
  const val ACTION_PLUS = "expo.modules.workoutnotification.PLUS"
  const val ACTION_SKIP = "expo.modules.workoutnotification.SKIP"
  const val ACTION_REST_END = "expo.modules.workoutnotification.REST_END"

  // Màn đang tập đang hiện (màn đó tự rung và đổi thanh nghỉ khi hết giờ). Mất khi tiến trình bị đóng: khi đó coi như không hiện.
  @Volatile var restBarShown = false
  // Có khi app đang chạy (module JS đã tạo): nút trên thông báo chuyển cho JS (action, setId).
  @Volatile var onAction: ((String, String?) -> Unit)? = null

  class State(val workoutId: String, val title: String, val startedAt: Long, var restEndsAt: Long?, var steps: JSONArray)

  fun show(context: Context, state: State) {
    save(context, state)
    render(context, state)
  }

  fun hide(context: Context) {
    context.getSystemService(AlarmManager::class.java).cancel(restEndIntent(context))
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().apply()
    NotificationManagerCompat.from(context).cancel(TAG, ID)
    NotificationManagerCompat.from(context).cancel(TAG, REST_ID)
  }

  fun load(context: Context): State? {
    val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val workoutId = p.getString("workoutId", null) ?: return null
    val steps = try { JSONArray(p.getString("steps", "[]")) } catch (e: Exception) { JSONArray() }
    return State(workoutId, p.getString("title", "") ?: "", p.getLong("startedAt", 0L), if (p.contains("restEndsAt")) p.getLong("restEndsAt", 0L) else null, steps)
  }

  private fun save(context: Context, s: State) {
    val e = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
      .putString("workoutId", s.workoutId).putString("title", s.title).putLong("startedAt", s.startedAt).putString("steps", s.steps.toString())
    if (s.restEndsAt != null) e.putLong("restEndsAt", s.restEndsAt!!) else e.remove("restEndsAt")
    e.apply()
  }

  fun render(context: Context, s: State) {
    val now = System.currentTimeMillis()
    val restEndsAt = s.restEndsAt
    val resting = restEndsAt != null && restEndsAt > now
    val step = s.steps.optJSONObject(0)
    ensureChannel(context)
    val builder = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(smallIcon(context))
      .setContentTitle(s.title)
      // Giống nextText ở src/workout/notifySteps.ts.
      .setContentText(if (step != null) "Tiếp: ${step.optString("label")}" else "Đã xong mọi set")
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setSilent(true)
      .setCategory(NotificationCompat.CATEGORY_WORKOUT)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setShowWhen(true)
      .setUsesChronometer(true)
      .setWhen(if (resting) restEndsAt!! else s.startedAt)
      .setChronometerCountDown(resting)
    openAppIntent(context)?.let { builder.setContentIntent(it) }
    if (resting) {
      builder.addAction(0, "−15 giây", actionIntent(context, ACTION_MINUS))
      builder.addAction(0, "+15 giây", actionIntent(context, ACTION_PLUS))
      builder.addAction(0, "Bỏ qua", actionIntent(context, ACTION_SKIP))
    } else if (step != null) {
      if (step.optBoolean("ready")) builder.addAction(0, "Xong set", actionIntent(context, ACTION_DONE))
      else openSetIntent(context, step.optString("setId"))?.let { builder.addAction(0, "Mở set", it) }
    }
    try {
      NotificationManagerCompat.from(context).notify(TAG, ID, builder.build())
    } catch (e: SecurityException) {
      // Chưa được phép gửi thông báo: buổi tập vẫn chạy bình thường.
    }
    if (resting) scheduleRestEnd(context, restEndsAt!!) else context.getSystemService(AlarmManager::class.java).cancel(restEndIntent(context))
  }

  // Nút trên thông báo. Trả về false nếu không làm gì.
  fun handle(context: Context, action: String): Boolean {
    val s = load(context) ?: return false
    val now = System.currentTimeMillis()
    val restEndsAt = s.restEndsAt
    val resting = restEndsAt != null && restEndsAt > now
    val step = s.steps.optJSONObject(0)
    val valid = when (action) {
      ACTION_DONE -> !resting && step != null && step.optBoolean("ready")
      ACTION_MINUS, ACTION_PLUS, ACTION_SKIP -> resting
      else -> false
    }
    if (!valid) return false
    onAction?.let {
      it(action.substringAfterLast('.').lowercase(), step?.optString("setId"))
      return true
    }
    when (action) {
      ACTION_DONE -> {
        step!!
        val restSec = step.optLong("restSec")
        val v = step.optJSONObject("values")
        val ticked = write(context) { db ->
          db.compileStatement(
            """UPDATE sets SET weight_kg = ?, reps = ?, duration_sec = ?, distance_m = ?, completed = 1, completed_at = ?, updated_at = ?
               WHERE id = ? AND completed = 0 AND deleted_at IS NULL AND workout_exercise_id IN
                 (SELECT we.id FROM workout_exercises we JOIN workouts w ON w.id = we.workout_id
                  WHERE w.id = ? AND w.status = 'active' AND w.deleted_at IS NULL AND we.deleted_at IS NULL)""",
          ).run {
            bindNumber(1, v, "weightKg"); bindNumber(2, v, "reps"); bindNumber(3, v, "durationSec"); bindNumber(4, v, "distanceM")
            bindLong(5, now); bindLong(6, now); bindString(7, step.optString("setId")); bindString(8, s.workoutId)
            val n = executeUpdateDelete()
            if (n == 1) setRest(db, s.workoutId, now + restSec * 1000, restSec)
            n == 1
          }
        } ?: return false
        s.steps.remove(0)
        // Set đã bị sửa hoặc xóa trong app (chuỗi cũ): bỏ bước này, không chạy nghỉ; JS tính lại khi mở app.
        if (ticked) s.restEndsAt = now + restSec * 1000
      }
      ACTION_MINUS, ACTION_PLUS -> {
        val delta = if (action == ACTION_PLUS) 15L else -15L
        val end = restEndsAt!! + delta * 1000
        // Như shiftRest ở src/workout/rest.ts: rút ngắn tới hết nghỉ thì kết thúc nghỉ, không báo.
        write(context) { db ->
          if (end <= now) setRest(db, s.workoutId, null, null)
          else db.execSQL("UPDATE workouts SET rest_ends_at = ?, rest_total_sec = rest_total_sec + ? WHERE id = ?", arrayOf<Any?>(end, delta, s.workoutId))
        } ?: return false
        s.restEndsAt = if (end <= now) null else end
      }
      ACTION_SKIP -> {
        write(context) { db -> setRest(db, s.workoutId, null, null) } ?: return false
        s.restEndsAt = null
      }
      else -> return false
    }
    NotificationManagerCompat.from(context).cancel(TAG, REST_ID)
    show(context, s)
    return true
  }

  // Hết giờ nghỉ (báo thức): báo "Hết giờ nghỉ" rồi đổi thông báo thường trực sang đếm lên
  // (Chronometer đếm ngược quá 0 sẽ hiện số âm).
  fun restEnded(context: Context) {
    val s = load(context) ?: return
    val end = s.restEndsAt ?: return
    // Báo thức cũ còn sót (giờ nghỉ đã đổi): bỏ qua, báo thức mới đã được hẹn.
    if (System.currentTimeMillis() < end - 1000) return
    if (restBarShown && foreground()) {
      // Đang ở màn đang tập: màn đó rung và đổi thanh nghỉ, ở đây chỉ kêu.
      try { RingtoneManager.getRingtone(context, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION))?.play() } catch (e: Exception) {}
    } else {
      ensureRestChannel(context)
      val builder = NotificationCompat.Builder(context, REST_CHANNEL)
        .setSmallIcon(smallIcon(context))
        .setContentTitle("Hết giờ nghỉ")
        .setContentText(s.title)
        .setAutoCancel(true)
        .setCategory(NotificationCompat.CATEGORY_ALARM)
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      openAppIntent(context)?.let { builder.setContentIntent(it) }
      try { NotificationManagerCompat.from(context).notify(TAG, REST_ID, builder.build()) } catch (e: SecurityException) {}
    }
    render(context, s)
  }

  private fun setRest(db: SQLiteDatabase, workoutId: String, endsAt: Long?, totalSec: Long?) {
    db.execSQL("UPDATE workouts SET rest_ends_at = ?, rest_total_sec = ? WHERE id = ? AND status = 'active'", arrayOf<Any?>(endsAt, totalSec, workoutId))
  }

  private fun android.database.sqlite.SQLiteStatement.bindNumber(i: Int, o: org.json.JSONObject?, key: String) {
    if (o == null || o.isNull(key)) bindNull(i) else bindDouble(i, o.getDouble(key))
  }

  // Cùng file với expo-sqlite (filesDir/SQLite/lite.db, chế độ WAL). Lỗi ghi thì không làm gì để khỏi hỏng buổi tập.
  private fun <T> write(context: Context, block: (SQLiteDatabase) -> T): T? {
    val file = File(context.filesDir, "SQLite/lite.db")
    if (!file.exists()) return null
    return try {
      SQLiteDatabase.openDatabase(file.path, null, SQLiteDatabase.OPEN_READWRITE or SQLiteDatabase.ENABLE_WRITE_AHEAD_LOGGING).use { db ->
        db.beginTransaction()
        try {
          block(db).also { db.setTransactionSuccessful() }
        } finally {
          db.endTransaction()
        }
      }
    } catch (e: Exception) {
      Log.w(LOG, "Không ghi được buổi tập", e)
      null
    }
  }

  private fun foreground(): Boolean {
    val info = ActivityManager.RunningAppProcessInfo()
    ActivityManager.getMyMemoryState(info)
    return info.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND
  }

  private fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(NotificationManager::class.java)
    if (manager.getNotificationChannel(CHANNEL) == null) {
      manager.createNotificationChannel(NotificationChannel(CHANNEL, "Đang tập", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
    }
  }

  private fun ensureRestChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(NotificationManager::class.java)
    if (manager.getNotificationChannel(REST_CHANNEL) == null) {
      manager.createNotificationChannel(
        NotificationChannel(REST_CHANNEL, "Hết giờ nghỉ", NotificationManager.IMPORTANCE_HIGH).apply {
          enableVibration(true)
          vibrationPattern = longArrayOf(0, 400, 200, 400)
          lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
        },
      )
    }
  }

  private fun smallIcon(context: Context): Int {
    val id = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    return if (id != 0) id else context.applicationInfo.icon
  }

  private fun openAppIntent(context: Context): PendingIntent? {
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
    launch.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
    return PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  // "Mở set": mở màn đang tập tới đúng set (lite://workout?set=…). Android bắt mở khóa trước khi mở app.
  private fun openSetIntent(context: Context, setId: String): PendingIntent? {
    val intent = Intent(Intent.ACTION_VIEW, Uri.parse("lite://workout?set=${Uri.encode(setId)}")).setPackage(context.packageName)
    intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
    return PendingIntent.getActivity(context, 1, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  private fun actionIntent(context: Context, action: String): PendingIntent {
    val intent = Intent(context, ActionReceiver::class.java).setAction(action)
    return PendingIntent.getBroadcast(context, action.hashCode(), intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  private fun restEndIntent(context: Context): PendingIntent {
    val intent = Intent(context, ActionReceiver::class.java).setAction(ACTION_REST_END)
    return PendingIntent.getBroadcast(context, ID, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  // alarmClock không bị hệ thống hoãn để tiết kiệm pin (quyền USE_EXACT_ALARM khai báo trong app.json).
  private fun scheduleRestEnd(context: Context, at: Long) {
    val alarms = context.getSystemService(AlarmManager::class.java)
    val pending = restEndIntent(context)
    try {
      val show = openAppIntent(context) ?: pending
      alarms.setAlarmClock(AlarmManager.AlarmClockInfo(at, show), pending)
    } catch (e: SecurityException) {
      alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
    }
  }
}

class ActionReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action ?: return
    if (action == WorkoutNotification.ACTION_REST_END) WorkoutNotification.restEnded(context)
    else WorkoutNotification.handle(context, action)
  }
}

class WorkoutNotificationModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "Mất context của app" }

  override fun definition() = ModuleDefinition {
    Name("WorkoutNotification")

    Events("onAction")

    OnCreate {
      WorkoutNotification.onAction = { action, setId -> sendEvent("onAction", mapOf("action" to action, "setId" to setId)) }
    }

    OnDestroy {
      WorkoutNotification.onAction = null
    }

    // steps: chuỗi set JSON do tickSteps (notifySteps.ts) tính.
    Function("show") { workoutId: String, title: String, startedAt: Double, restEndsAt: Double?, steps: String ->
      // Mở lại app hoặc đổi buổi thì gỡ báo "Hết giờ nghỉ" cũ (như bản v0.8).
      NotificationManagerCompat.from(context).cancel(WorkoutNotification.TAG, WorkoutNotification.REST_ID)
      WorkoutNotification.show(context, WorkoutNotification.State(workoutId, title, startedAt.toLong(), restEndsAt?.toLong(), JSONArray(steps)))
    }

    Function("hide") {
      WorkoutNotification.hide(context)
    }

    Function("dismissRestAlert") {
      NotificationManagerCompat.from(context).cancel(WorkoutNotification.TAG, WorkoutNotification.REST_ID)
    }

    Function("setRestBarShown") { shown: Boolean ->
      WorkoutNotification.restBarShown = shown
    }

    // Pin "Không hạn chế" (Samsung) là app được bỏ qua tối ưu pin. "Ứng dụng ngủ" của Samsung thì không đọc được.
    Function("batteryUnrestricted") {
      context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName)
    }
  }
}
