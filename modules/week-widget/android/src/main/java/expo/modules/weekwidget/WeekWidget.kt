package expo.modules.weekwidget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.text.SpannableString
import android.text.Spanned
import android.text.style.StyleSpan
import android.view.View
import android.widget.RemoteViews
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONObject
import java.util.Calendar
import java.util.Locale

// Widget 4×1 "tuần này" (đặc tả v0.14, phương án A của bản thiết kế): số buổi tuần này, chuỗi tuần, 7 ô T2–CN.
// JS chỉ gửi số buổi đã lưu theo ngày (giờ máy); Kotlin tự tính tuần và chuỗi lúc vẽ, nên sang ngày mới vẽ lại không cần JS.
object WeekWidget {
  private const val PREFS = "week-widget"
  private const val KEY_DAYS = "days"
  const val ACTION_DAY = "expo.modules.weekwidget.DAY"

  const val DONE = 0
  const val REST = 1 // ngày đã qua, không tập
  const val FUTURE = 2

  class Week(val count: Int, val streak: Int, val states: IntArray, val today: Int)

  private fun key(c: Calendar) =
    String.format(Locale.ROOT, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH))

  private fun plusDays(c: Calendar, n: Int): Calendar = (c.clone() as Calendar).apply { add(Calendar.DAY_OF_MONTH, n) }

  // Tuần tính từ thứ Hai như Hồ sơ. Chuỗi: số tuần liên tiếp có ít nhất một buổi, tính cả tuần này nếu đã tập,
  // tuần này chưa tập thì tính từ tuần trước.
  fun week(days: Map<String, Int>, now: Calendar): Week {
    val today = (now.get(Calendar.DAY_OF_WEEK) + 5) % 7 // thứ Hai = 0 … Chủ nhật = 6
    val monday = (now.clone() as Calendar).apply {
      set(Calendar.HOUR_OF_DAY, 12) // giữa trưa, để cộng trừ ngày không lệch vì giờ mùa hè
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
      add(Calendar.DAY_OF_MONTH, -today)
    }
    fun sessions(weekStart: Calendar) = (0..6).sumOf { days[key(plusDays(weekStart, it))] ?: 0 }

    val states = IntArray(7) { i ->
      when {
        (days[key(plusDays(monday, i))] ?: 0) > 0 -> DONE
        i < today -> REST
        else -> FUTURE
      }
    }
    val count = sessions(monday)
    var streak = 0
    var w = if (count > 0) monday else plusDays(monday, -7)
    while (streak < 5000 && sessions(w) > 0) {
      streak++
      w = plusDays(w, -7)
    }
    return Week(count, streak, states, today)
  }

  fun setDays(context: Context, json: String) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_DAYS, json).apply()
    updateAll(context)
  }

  private fun readDays(context: Context): Map<String, Int> {
    val json = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_DAYS, null) ?: return emptyMap()
    return try {
      val o = JSONObject(json)
      o.keys().asSequence().associateWith { o.getInt(it) }
    } catch (e: Exception) {
      emptyMap()
    }
  }

  fun updateAll(context: Context) {
    val manager = AppWidgetManager.getInstance(context)
    val ids = manager.getAppWidgetIds(ComponentName(context, WeekWidgetProvider::class.java))
    val alarms = context.getSystemService(AlarmManager::class.java)
    if (ids.isEmpty()) {
      alarms.cancel(dayIntent(context))
      return
    }
    manager.updateAppWidget(ids, render(context, week(readDays(context), Calendar.getInstance())))
    // Vẽ lại ngay sau nửa đêm. Báo thức không chính xác là đủ: máy đang ngủ thì báo lúc màn hình sáng lại.
    val midnight = plusDays(Calendar.getInstance(), 1).apply {
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 1)
      set(Calendar.MILLISECOND, 0)
    }
    alarms.set(AlarmManager.RTC, midnight.timeInMillis, dayIntent(context))
  }

  private fun dayIntent(context: Context): PendingIntent =
    PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, WeekWidgetProvider::class.java).setAction(ACTION_DAY),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

  private val labels = arrayOf("T2", "T3", "T4", "T5", "T6", "T7", "CN")
  private val labelIds = intArrayOf(R.id.week_widget_label_0, R.id.week_widget_label_1, R.id.week_widget_label_2, R.id.week_widget_label_3, R.id.week_widget_label_4, R.id.week_widget_label_5, R.id.week_widget_label_6)
  private val frameIds = intArrayOf(R.id.week_widget_frame_0, R.id.week_widget_frame_1, R.id.week_widget_frame_2, R.id.week_widget_frame_3, R.id.week_widget_frame_4, R.id.week_widget_frame_5, R.id.week_widget_frame_6)
  private val cellIds = intArrayOf(R.id.week_widget_cell_0, R.id.week_widget_cell_1, R.id.week_widget_cell_2, R.id.week_widget_cell_3, R.id.week_widget_cell_4, R.id.week_widget_cell_5, R.id.week_widget_cell_6)

  private fun render(context: Context, w: Week): RemoteViews {
    val views = RemoteViews(context.packageName, R.layout.week_widget)
    views.setTextViewText(R.id.week_widget_count, w.count.toString())
    views.setViewVisibility(R.id.week_widget_streak, if (w.streak > 0) View.VISIBLE else View.GONE)
    views.setTextViewText(R.id.week_widget_streak, "Chuỗi ${w.streak} tuần")
    for (i in 0..6) {
      val isToday = i == w.today
      val label = SpannableString(labels[i])
      if (isToday) label.setSpan(StyleSpan(Typeface.BOLD), 0, label.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
      views.setTextViewText(labelIds[i], label)
      views.setTextColor(labelIds[i], Color.parseColor(if (isToday) "#F2F3F5" else "#A2A8B1"))
      views.setInt(frameIds[i], "setBackgroundResource", if (isToday) R.drawable.week_widget_ring else 0)
      val bg = when (w.states[i]) {
        DONE -> R.drawable.week_widget_done
        REST -> R.drawable.week_widget_rest
        else -> R.drawable.week_widget_future
      }
      views.setInt(cellIds[i], "setBackgroundResource", bg)
      views.setImageViewResource(cellIds[i], if (w.states[i] == DONE) R.drawable.week_widget_check else 0)
    }
    val trained = w.states.indices.filter { w.states[it] == DONE }.joinToString(", ") { labels[it] }
    views.setContentDescription(
      R.id.week_widget_root,
      "${w.count} buổi tuần này" + (if (w.streak > 0) ", chuỗi ${w.streak} tuần" else "") + (if (trained.isNotEmpty()) ", đã tập $trained" else ""),
    )
    // Chạm mở app ở tab Tập (đường dẫn gốc của expo-router).
    val open = Intent(Intent.ACTION_VIEW, Uri.parse("lite:///")).setPackage(context.packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    views.setOnClickPendingIntent(R.id.week_widget_root, PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
    return views
  }
}

class WeekWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = WeekWidget.updateAll(context)

  override fun onReceive(context: Context, intent: Intent) {
    super.onReceive(context, intent)
    when (intent.action) {
      WeekWidget.ACTION_DAY, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED, Intent.ACTION_DATE_CHANGED -> WeekWidget.updateAll(context)
    }
  }

  override fun onDisabled(context: Context) = WeekWidget.updateAll(context) // không còn widget: hủy báo thức nửa đêm
}

class WeekWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("WeekWidget")

    Function("setDays") { days: String ->
      WeekWidget.setDays(requireNotNull(appContext.reactContext) { "Mất context của app" }, days)
    }
  }
}
