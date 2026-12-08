package com.streamsphere.common;

import java.util.Locale;

public final class SlugUtils {

    private SlugUtils() {
    }

    public static String toActorSlug(String name) {
        if (name == null || name.isBlank()) {
            return "actor-unknown";
        }
        String clean = name.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        return "actor-" + (clean.isEmpty() ? "unknown" : clean);
    }

    public static String toGenreSlug(String name) {
        if (name == null || name.isBlank()) {
            return "general";
        }
        return name.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
    }
}
