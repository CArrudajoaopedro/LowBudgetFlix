import { Platform } from "react-native";

export const theme = {
  colors: {
    bgPrimary: "#0f1014",
    bgSecondary: "#181a20",
    bgSurface: "#22252e",
    bgSurfaceHover: "#2c303c",

    accentPrimary: "#e50914",
    accentHover: "#f40612",
    danger: "#ef4444",
    success: "#22c55e",
    successText: "#86efac",

    textPrimary: "#f5f5f7",
    textSecondary: "#a1a1aa",
    textMuted: "#71717a",

    border: "#2e323d",
    overlay: "rgba(0, 0, 0, 0.65)",
    accentSoft: "rgba(229, 9, 20, 0.15)",
  },

  radius: {
    sm: 6,
    md: 10,
    pill: 999,
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
  },

  shadowCard: Platform.select({
    ios: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.45,
      shadowRadius: 12,
    },
    android: {
      elevation: 6,
    },
    default: {},
  }),
};
