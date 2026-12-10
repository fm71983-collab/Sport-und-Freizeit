package de.fm71983.laufzentrale;

import android.content.Context;
import android.content.pm.PackageInfo;

/** Versionsname aus dem Paket lesen (ohne BuildConfig, das AGP 8 nicht mehr standardmäßig erzeugt). */
final class BuildConfigShim {
    private BuildConfigShim() { }

    static String versionName(Context ctx) {
        try {
            PackageInfo p = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
            return p.versionName == null ? "" : p.versionName;
        } catch (Exception e) {
            return "";
        }
    }
}
