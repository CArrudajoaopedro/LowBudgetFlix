import { StyleSheet } from "react-native";
import { theme } from "./theme";

export const adminStyles = StyleSheet.create({
  pageHeading: {
    marginTop: 16,
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: theme.colors.textPrimary,
    marginTop: 4,
  },
  pageSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    marginTop: 6,
  },
  eyebrow: {
    color: theme.colors.accentPrimary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  sectionGrid: {
    gap: 12,
  },
  sectionCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    minHeight: 110,
  },
  sectionCardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.textPrimary,
  },
  sectionCardDesc: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  sectionCardArrow: {
    color: theme.colors.accentPrimary,
    fontSize: 24,
    fontWeight: "700",
  },
  backLink: {
    marginBottom: 14,
    paddingVertical: 6,
  },
  backLinkText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
  },
  formCardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: theme.colors.textPrimary,
    marginBottom: 16,
  },
  formGrid: {
    gap: 4,
  },
  formActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 8,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44,
    marginBottom: 12,
  },
  checkboxLabel: {
    color: theme.colors.textSecondary,
    fontSize: 14,
  },
  recordsSection: {
    marginTop: 28,
    marginBottom: 16,
  },
  recordsHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  recordList: {
    gap: 10,
  },
  recordRow: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  recordTitle: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  recordId: {
    color: theme.colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  recordActions: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  recordActionBtn: {
    flex: 1,
  },
  muted: {
    color: theme.colors.textSecondary,
    paddingVertical: 12,
  },
  success: {
    color: theme.colors.successText,
    fontSize: 14,
    marginTop: 10,
  },
});
