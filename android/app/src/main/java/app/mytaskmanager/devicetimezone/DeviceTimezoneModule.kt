package app.mytaskmanager.devicetimezone

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.util.TimeZone

/**
 * Reads the CURRENT system timezone.
 *
 * Hermes caches the local timezone, so `Intl.DateTimeFormat().resolvedOptions()`
 * can keep returning the old zone after the user changed it in system settings.
 * `TimeZone.setDefault(null)` makes the JVM re-read the system value (same as
 * Android's own ACTION_TIMEZONE_CHANGED handling).
 */
class DeviceTimezoneModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun getTimeZoneId(promise: Promise) {
    try {
      TimeZone.setDefault(null)
      promise.resolve(TimeZone.getDefault().id)
    } catch (error: Exception) {
      promise.resolve(null)
    }
  }

  companion object {
    const val NAME = "DeviceTimezone"
  }
}
