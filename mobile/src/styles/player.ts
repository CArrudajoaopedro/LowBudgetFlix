import { StyleSheet } from "react-native";
import { theme } from "./theme";

export const playerStyles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: theme.colors.bgPrimary,
  },
  back: {
    marginVertical: 14,
  },
  status: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  statusText: {
    color: theme.colors.textSecondary,
    textAlign: "center",
  },
  header: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: theme.colors.textPrimary,
    marginTop: 4,
  },
  eyebrow: {
    color: theme.colors.textSecondary,
    fontSize: 13,
  },
  qualityRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  qualityLabel: {
    color: theme.colors.textSecondary,
    fontSize: 14,
  },
  videoContainer: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#000000",
    borderRadius: theme.radius.md,
    overflow: "hidden",
  },
  video: {
    width: "100%",
    height: "100%",
  },
  empty: {
    paddingVertical: 40,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  emptyText: {
    marginTop: 10,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },
  synopsis: {
    marginTop: 16,
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
});
