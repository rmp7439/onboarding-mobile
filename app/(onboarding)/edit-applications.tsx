import { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { Screen, Card, SectionTitle, Button } from "../../src/components";
import { colors, spacing, typography, radius } from "../../src/theme";
import { api } from "../../src/api/apiClient";
import { lightImpact } from "../../src/utils/haptics";
import { useOnboarding } from "../../src/context/OnboardingContext";
import { startEditingApplication } from "../../src/utils/editHelper";

export default function EditApplicationsScreen() {
  const router = useRouter();
  const { updateData, ownerId } = useOnboarding();
  const [applications, setApplications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const fetchApplications = useCallback(async () => {
    setIsLoading(true);
    try {
      const [appsData, updatesData] = await Promise.all([
        api.getMyApplications(),
        api.getMyUpdateRequests(),
      ]);

      const actionableApps = appsData
        .filter((app: any) =>
          ["RETURNED_FOR_CORRECTION", "REJECTED"].includes(
            app.status.toUpperCase(),
          ),
        )
        .map((app: any) => ({ ...app, isUpdate: false }));

      const actionableUpdates = updatesData.map((upd: any) => ({
        ...upd,
        isUpdate: true,
      }));

      const combined = [...actionableApps, ...actionableUpdates].sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );

      setApplications(combined);
    } catch (error) {
      console.error("Failed to fetch applications", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchApplications();
    }, [fetchApplications]),
  );

  const handleContinueEditing = async (id: string) => {
    if (loadingId) return;
    lightImpact();
    setLoadingId(id);
    try {
      const profile = await api.getEmployeeProfile(id);
      await startEditingApplication(profile, updateData, router, ownerId);
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "Could not load employee details.");
    } finally {
      setLoadingId(null);
    }
  };

  const handleEditUpdate = (item: any) => {
    lightImpact();
    updateData({
      updationData: {
        employeeCode: item.employeeCode,
        firstName: item.firstName,
        surname: item.surname,
        fatherName: item.fatherName,
        updateFor:
          item.updateCategory === "BANK_DETAILS"
            ? "Bank Details"
            : item.updateCategory === "MOBILE_NUMBER"
              ? "Mobile Number"
              : item.updateCategory === "AADHAAR_DETAILS"
                ? "Aadhar Details"
                : "Other Updates",
        bank:
          item.updateCategory === "BANK_DETAILS"
            ? item.updateData
            : {
                accountHolderName: "",
                bankName: "",
                accountNumber: "",
                ifsc: "",
                micr: "",
              },
        mobile:
          item.updateCategory === "MOBILE_NUMBER"
            ? item.updateData
            : { mobile: "" },
        aadhaar:
          item.updateCategory === "AADHAAR_DETAILS"
            ? {
                aadhaar: item.updateData.aadhaar || "",
                nameAsPerAadhaar: item.updateData.nameAsPerAadhaar || "",
                dob: item.updateData.dob || "",
                address: item.updateData.address || "",
                frontUri: null,
                frontFilename: null,
                backUri: null,
                backFilename: null,
              }
            : {
                aadhaar: "",
                nameAsPerAadhaar: "",
                dob: "",
                address: "",
                frontUri: null,
                frontFilename: null,
                backUri: null,
                backFilename: null,
              },
        other:
          item.updateCategory === "OTHER_UPDATES"
            ? {
                description: item.updateData.description || "",
                documents: Array(5).fill({ uri: null, filename: null }),
              }
            : {
                description: "",
                documents: Array(5).fill({ uri: null, filename: null }),
              },
        bankDocumentUri: null,
        bankDocumentFilename: null,
      },
    });
    router.push("/(onboarding)/update-guard");
  };

  const renderItem = ({ item }: { item: any }) => {
    const isUpdate = item.isUpdate;
    const statusStyle =
      item.status.toUpperCase() === "REJECTED"
        ? { bg: "#FEE2E2", text: colors.error, label: "REJECTED" }
        : { bg: "#FEF3C7", text: colors.warning, label: "RETURNED" };

    const date = new Date(item.updatedAt || item.createdAt).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      },
    );

    const title = isUpdate
      ? `UPDATE: ${item.updateCategory.replace(/_/g, " ")}`
      : `${item.firstName} ${item.surname}`;
    const subtitle = isUpdate
      ? `${item.firstName} ${item.surname} (${item.employeeCode})`
      : `Code: ${item.employeeCode || "Pending Assignment"}`;

    return (
      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.nameText} numberOfLines={1}>
            {title}
          </Text>
          <View style={[styles.badge, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.badgeText, { color: statusStyle.text }]}>
              {statusStyle.label}
            </Text>
          </View>
        </View>

        <Text style={styles.dateText}>{subtitle}</Text>

        <View style={styles.reasonContainer}>
          {!isUpdate &&
          item.status.toUpperCase() === "REJECTED" &&
          item.rejectReason ? (
            <>
              <Text
                style={[
                  styles.reasonText,
                  { fontWeight: "bold", marginBottom: 2 },
                ]}
              >
                Reason for Rejection
              </Text>
              <Text style={styles.reasonText}>{item.rejectReason}</Text>
            </>
          ) : (
            <Text style={styles.reasonText} numberOfLines={3}>
              {isUpdate
                ? item.correctionRemark ||
                  item.rejectReason ||
                  "Action required."
                : item.correctionRemark || "Action required."}{" "}
            </Text>
          )}
        </View>

        <Text style={styles.dateText}>Last Updated: {date}</Text>

        <Button
          title={isUpdate ? "Edit Update Request" : "Continue Editing"}
          loading={loadingId === item.id}
          disabled={loadingId !== null}
          onPress={() =>
            isUpdate ? handleEditUpdate(item) : handleContinueEditing(item.id)
          }
          style={styles.editButton}
        />
      </Card>
    );
  };

  return (
    <Screen style={styles.container} scrollable={false}>
      <SectionTitle
        title="Action Required"
        subtitle="Applications requiring your attention"
        style={styles.header}
      />

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={applications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              No applications require corrections at this time.
            </Text>
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: spacing.md },
  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  listContent: { paddingBottom: spacing.xl, gap: spacing.md },
  card: { padding: spacing.md },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.xs,
  },
  nameText: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: typography.fontWeight.bold,
    textTransform: "uppercase",
  },
  reasonContainer: {
    backgroundColor: "#F9FAFB",
    padding: spacing.sm,
    borderRadius: radius.sm,
    marginVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reasonText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    fontStyle: "italic",
  },
  dateText: {
    fontSize: typography.fontSize.sm,
    color: colors.border,
    marginBottom: spacing.sm,
  },
  editButton: { width: "100%" },
  emptyText: {
    textAlign: "center",
    color: colors.textSecondary,
    marginTop: spacing.xl,
  },
});