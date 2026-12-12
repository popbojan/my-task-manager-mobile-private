package app.mytaskmanager.deviceandroidid

import android.annotation.SuppressLint
import android.provider.Settings
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.security.MessageDigest

/**
 * Exposes ONLY the SHA-256 hash of the Android ID (`Settings.Secure.ANDROID_ID`)
 * for the `X-Device-Android-Id` header. The raw value never crosses the bridge.
 *
 * Hash = SHA-256( lowercase(androidId) as UTF-8 ) as 64-char lowercase hex.
 */
class DeviceAndroidIdModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun getAndroidId(promise: Promise) {
    try {
      promise.resolve(computeAndroidId())
    } catch (error: Exception) {
      promise.resolve(null)
    }
  }

  @SuppressLint("HardwareIds")
  private fun computeAndroidId(): String? {
    val raw =
        Settings.Secure.getString(
            reactApplicationContext.contentResolver,
            Settings.Secure.ANDROID_ID,
        )?.trim()?.lowercase()
    if (raw.isNullOrEmpty() || raw == KNOWN_BROKEN_ANDROID_ID) {
      return null
    }
    val digest = MessageDigest.getInstance("SHA-256").digest(raw.toByteArray(Charsets.UTF_8))
    return digest.joinToString("") { "%02x".format(it) }
  }

  companion object {
    const val NAME = "DeviceAndroidId"

    /** Shared by many old/emulated devices — not usable as an identity. */
    private const val KNOWN_BROKEN_ANDROID_ID = "9774d56d682e549c"
  }
}
