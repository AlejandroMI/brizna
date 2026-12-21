package es.brizna.campo;

import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import java.io.FileInputStream;
import java.io.IOException;
import java.nio.MappedByteBuffer;
import java.nio.channels.FileChannel;

/** The .tflite assets are uncompressed. Let Android reclaim their clean pages
 * instead of retaining a second copy in a direct buffer for each interpreter. */
final class ModelAssets {
    private ModelAssets() {}
    static MappedByteBuffer open(AssetManager assets, String name) throws IOException {
        try (AssetFileDescriptor fd = assets.openFd(name);
             FileInputStream stream = fd.createInputStream()) {
            return stream.getChannel().map(FileChannel.MapMode.READ_ONLY,
                fd.getStartOffset(), fd.getLength());
        }
    }
}
