package app.mytaskmanager.blockstore

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.google.android.gms.auth.blockstore.Blockstore
import com.google.android.gms.auth.blockstore.RetrieveBytesRequest
import com.google.android.gms.auth.blockstore.StoreBytesData

/**
 * Minimal bridge to Google Block Store. Used only for the installation id so
 * it can survive an uninstall/reinstall on the same device (Google Backup on).
 *
 * Local-only (shouldBackupToCloud = false): the id is never copied to the
 * cloud. If it ever travels to another phone (device-to-device restore) the
 * backend answers 409 DEVICE_*_MISMATCH and the app rotates the id.
 */
class DeviceBlockStoreModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun getItem(key: String, promise: Promise) {
    try {
      val client = Blockstore.getClient(reactApplicationContext)
      val request = RetrieveBytesRequest.Builder().setKeys(listOf(key)).build()
      client
          .retrieveBytes(request)
          .addOnSuccessListener { response ->
            val bytes = response.blockstoreDataMap[key]?.bytes
            promise.resolve(bytes?.toString(Charsets.UTF_8))
          }
          .addOnFailureListener { error -> promise.reject("E_BLOCKSTORE_READ", error) }
    } catch (error: Exception) {
      promise.reject("E_BLOCKSTORE_READ", error)
    }
  }

  @ReactMethod
  fun setItem(key: String, value: String, promise: Promise) {
    try {
      val client = Blockstore.getClient(reactApplicationContext)
      val data =
          StoreBytesData.Builder()
              .setKey(key)
              .setBytes(value.toByteArray(Charsets.UTF_8))
              .setShouldBackupToCloud(false)
              .build()
      client
          .storeBytes(data)
          .addOnSuccessListener { promise.resolve(true) }
          .addOnFailureListener { error -> promise.reject("E_BLOCKSTORE_WRITE", error) }
    } catch (error: Exception) {
      promise.reject("E_BLOCKSTORE_WRITE", error)
    }
  }

  companion object {
    const val NAME = "DeviceBlockStore"
  }
}
