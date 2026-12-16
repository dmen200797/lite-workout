package expo.modules.workoutnotification

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Thông báo thường trực của buổi tập, có đồng hồ do hệ thống tự chạy từng giây (Chronometer).
// Đang nghỉ: đếm ngược tới giờ hết nghỉ. Không nghỉ: đếm lên từ giờ bắt đầu buổi.
object WorkoutNotification {
  // Trùng kênh "workout" mà JS tạo bằng expo-notifications (tên và mức quan trọng do JS đặt).
  private const val CHANNEL = "workout"
  const val TAG = "lite-workout"
  private const val ID = 1
  const val EXTRA_TITLE = "title"
  const val EXTRA_STARTED_AT = "startedAt"

  fun show(context: Context, title: String, startedAt: Long, restEndsAt: Long?) {
    val now = System.currentTimeMillis()
    val resting = restEndsAt != null && restEndsAt > now
    ensureChannel(context)
    val builder = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(smallIcon(context))
      .setContentTitle(title)
      .setContentText(if (resting) "Đang nghỉ" else "Đang tập")
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setSilent(true)
      .setCategory(NotificationCompat.CATEGORY_WORKOUT)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setShowWhen(true)
      .setUsesChronometer(true)
      .setWhen(if (resting) restEndsAt!! else startedAt)
      .setChronometerCountDown(resting)
    openAppIntent(context)?.let { builder.setContentIntent(it) }
    try {
      NotificationManagerCompat.from(context).notify(TAG, ID, builder.build())
    } catch (e: SecurityException) {
      // Chưa được phép gửi thông báo: buổi tập vẫn chạy bình thường.
    }
    if (resting) scheduleRestEnd(context, title, startedAt, restEndsAt!!) else cancelRestEnd(context)
  }

  fun hide(context: Context) {
    cancelRestEnd(context)
    NotificationManagerCompat.from(context).cancel(TAG, ID)
  }

  private fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(NotificationManager::class.java)
    if (manager.getNotificationChannel(CHANNEL) == null) {
      manager.createNotificationChannel(NotificationChannel(CHANNEL, "Đang tập", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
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

  // Hết giờ nghỉ khi app đã đóng: không còn JS để đổi thông báo, nên hẹn báo thức để tự đổi sang đếm lên
  // (Chronometer đếm ngược quá 0 sẽ hiện số âm).
  private fun restEndIntent(context: Context, title: String?, startedAt: Long?): PendingIntent {
    val intent = Intent(context, RestEndedReceiver::class.java)
    if (title != null && startedAt != null) intent.putExtra(EXTRA_TITLE, title).putExtra(EXTRA_STARTED_AT, startedAt)
    return PendingIntent.getBroadcast(context, ID, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  private fun scheduleRestEnd(context: Context, title: String, startedAt: Long, at: Long) {
    val alarms = context.getSystemService(AlarmManager::class.java)
    val pending = restEndIntent(context, title, startedAt)
    val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
    try {
      if (exact) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
      else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
    } catch (e: SecurityException) {
      alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
    }
  }

  private fun cancelRestEnd(context: Context) {
    context.getSystemService(AlarmManager::class.java).cancel(restEndIntent(context, null, null))
  }
}

class RestEndedReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val title = intent.getStringExtra(WorkoutNotification.EXTRA_TITLE) ?: return
    val startedAt = intent.getLongExtra(WorkoutNotification.EXTRA_STARTED_AT, 0L)
    // Buổi đã kết thúc thì thông báo đã bị gỡ; không hiện lại.
    val active = context.getSystemService(NotificationManager::class.java).activeNotifications.any { it.tag == WorkoutNotification.TAG }
    if (active) WorkoutNotification.show(context, title, startedAt, null)
  }
}

class WorkoutNotificationModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "Mất context của app" }

  override fun definition() = ModuleDefinition {
    Name("WorkoutNotification")

    Function("show") { title: String, startedAt: Double, restEndsAt: Double? ->
      WorkoutNotification.show(context, title, startedAt.toLong(), restEndsAt?.toLong())
    }

    Function("hide") {
      WorkoutNotification.hide(context)
    }

    // Pin "Không hạn chế" (Samsung) là app được bỏ qua tối ưu pin. "Ứng dụng ngủ" của Samsung thì không đọc được.
    Function("batteryUnrestricted") {
      context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName)
    }
  }
}
