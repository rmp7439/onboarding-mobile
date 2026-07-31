import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import {
  Screen,
  Card,
  SectionTitle,
  SearchableDropdown,
} from "../../src/components";
import { colors, spacing, typography, radius } from "../../src/theme";
import { api } from "../../src/api/apiClient";
import { lightImpact } from "../../src/utils/haptics";

export default function MyApplicationsScreen() {
  const router = useRouter();
  const [applications, setApplications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Implementation of Month & Year Filters (Objective 7)
  const [selectedMonth, setSelectedMonth] = useState("ALL");
  const [selectedYear, setSelectedYear] = useState("ALL");

  const fetchApplications = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.getMyApplications();
      setApplications(data);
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

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      if (selectedMonth === "ALL" && selectedYear === "ALL") return true;
      if (!app.joiningDate) return false;
      const d = new Date(app.joiningDate);
      const m = (d.getMonth() + 1).toString();
      const y = d.getFullYear().toString();

      if (selectedMonth !== "ALL" && m !== selectedMonth) return false;
      if (selectedYear !== "ALL" && y !== selectedYear) return false;
      return true;
    });
  }, [applications, selectedMonth, selectedYear]);

  const getStatusStyle = (status: string) => {
    switch (status.toUpperCase()) {
      case "APPROVED":
        return { bg: "#DCFCE7", text: colors.success };
      case "REJECTED":
        return { bg: "#FEE2E2", text: colors.error };
      case "RETURNED_FOR_CORRECTION":
        return { bg: "#FEF3C7", text: colors.warning };
      default:
        return { bg: "#E6F4FE", text: colors.primary };
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const statusStyle = getStatusStyle(item.status);
    const date = new Date(item.uploadedAt).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    return (
      <Pressable
        onPress={() => {
          lightImpact();
          router.push({
            pathname: "/(onboarding)/profile",
            params: { id: item.id },
          });
        }}
      >
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.nameText}>
              {item.firstName} {item.surname}
            </Text>
            <View style={[styles.badge, { backgroundColor: statusStyle.bg }]}>
              <Text style={[styles.badgeText, { color: statusStyle.text }]}>
                {item.status.replace(/_/g, " ")}
              </Text>
            </View>
          </View>
          <Text style={styles.detailText}>
            Code: {item.employeeCode || "Pending Assignment"}
          </Text>
          <Text style={styles.detailText}>Mobile: +91 {item.mobile}</Text>
          <Text style={styles.dateText}>Created: {date}</Text>
        </Card>
      </Pressable>
    );
  };

  const months = [
    { label: "January", value: "1" },
    { label: "February", value: "2" },
    { label: "March", value: "3" },
    { label: "April", value: "4" },
    { label: "May", value: "5" },
    { label: "June", value: "6" },
    { label: "July", value: "7" },
    { label: "August", value: "8" },
    { label: "September", value: "9" },
    { label: "October", value: "10" },
    { label: "November", value: "11" },
    { label: "December", value: "12" },
  ];
  const currentYear = new Date().getFullYear();
  const startYear = 1997;
  const yearCount = currentYear - startYear + 1;
  const years = Array.from({ length: yearCount }, (_, i) => {
    const yearStr = (currentYear - i).toString();
    return { label: yearStr, value: yearStr };
  });

  return (
    <Screen style={styles.container} scrollable={false}>
      <SectionTitle
        title="My Applications"
        subtitle="Employees in your assigned units"
        style={styles.header}
      />

      <View style={styles.filterRow}>
        <View style={styles.filterItem}>
          <SearchableDropdown
            label="Month (DOJ)"
            options={[{ label: "All Months", value: "ALL" }, ...months]}
            value={selectedMonth}
            onSelect={setSelectedMonth}
          />
        </View>
        <View style={styles.filterItem}>
          <SearchableDropdown
            label="Year (DOJ)"
            options={[{ label: "All Years", value: "ALL" }, ...years]}
            value={selectedYear}
            onSelect={setSelectedYear}
          />
        </View>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredApplications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              No applications match the selected criteria.
            </Text>
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: spacing.xs },
  filterRow: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  filterItem: { flex: 1 },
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
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
    flex: 1,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    marginLeft: spacing.sm,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: typography.fontWeight.bold,
    textTransform: "uppercase",
  },
  detailText: {
    fontSize: typography.fontSize.md,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  dateText: {
    fontSize: typography.fontSize.sm,
    color: colors.border,
    marginTop: spacing.xs,
  },
  emptyText: {
    textAlign: "center",
    color: colors.textSecondary,
    marginTop: spacing.xl,
  },
});