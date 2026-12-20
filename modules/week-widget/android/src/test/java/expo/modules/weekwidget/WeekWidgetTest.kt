package expo.modules.weekwidget

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.Calendar

// Chạy: cd android && ./gradlew :week-widget:testReleaseUnitTest (sau expo prebuild).
class WeekWidgetTest {
  private val D = WeekWidget.DONE
  private val R = WeekWidget.REST
  private val F = WeekWidget.FUTURE

  private fun at(y: Int, m: Int, d: Int, h: Int = 9) = Calendar.getInstance().apply { clear(); set(y, m - 1, d, h, 0) }

  @Test
  fun thuNamDaTapBaBuoi() {
    // Tuần 14–20/12/2026: tập T2, T3 (hai buổi), T5; ba tuần trước mỗi tuần một buổi.
    val days = mapOf("2026-12-14" to 1, "2026-12-15" to 2, "2026-12-17" to 1, "2026-12-09" to 1, "2026-12-02" to 1, "2026-11-23" to 1)
    val w = WeekWidget.week(days, at(2026, 12, 17, 21))
    assertEquals(4, w.count)
    assertEquals(3, w.today)
    assertArrayEquals(intArrayOf(D, D, R, D, F, F, F), w.states)
    assertEquals(4, w.streak)
  }

  @Test
  fun thuHaiChuaTapThiChuoiTinhTuTuanTruoc() {
    val days = mapOf("2026-12-20" to 1, "2026-12-14" to 1, "2026-12-08" to 1)
    val w = WeekWidget.week(days, at(2026, 12, 21, 7))
    assertEquals(0, w.count)
    assertEquals(0, w.today)
    assertArrayEquals(intArrayOf(F, F, F, F, F, F, F), w.states)
    assertEquals(2, w.streak)
  }

  @Test
  fun chuNhatVaTuanBoTrongLamDutChuoi() {
    val days = mapOf("2026-12-20" to 1, "2026-12-06" to 1) // tuần 7–13/12 bỏ trống
    val w = WeekWidget.week(days, at(2026, 12, 20, 23))
    assertEquals(6, w.today)
    assertArrayEquals(intArrayOf(R, R, R, R, R, R, D), w.states)
    assertEquals(1, w.streak)
    assertEquals(0, WeekWidget.week(emptyMap(), at(2026, 12, 20)).streak)
  }

  @Test
  fun tuanQuaNamMoi() {
    // Tuần 28/12/2026–3/1/2027.
    val w = WeekWidget.week(mapOf("2027-01-02" to 1, "2026-12-22" to 1), at(2027, 1, 2))
    assertEquals(1, w.count)
    assertEquals(5, w.today)
    assertEquals(2, w.streak)
  }
}
