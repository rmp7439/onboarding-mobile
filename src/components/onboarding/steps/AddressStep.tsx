import React, { useState } from "react";
import { View, Text, Switch, StyleSheet } from "react-native";
import { Input, SearchableDropdown } from "../../index";
import { FormSection } from "../FormSection";
import { EmployeeFormData } from "../../../types/EmployeeForm";
import { allowOnlyNumbers } from "../../../utils/inputFilters";
import { useIndianLocations } from "../../../hooks/useIndianLocations";
import { colors, spacing, typography } from "../../../theme";

interface StepProps {
  formData: EmployeeFormData;
  updateField: (field: keyof EmployeeFormData, value: string) => void;
  errors: Partial<Record<keyof EmployeeFormData | string, string>>;
}

export function AddressStep({ formData, updateField, errors }: StepProps) {
  const { stateOptions: permStateOptions, cityOptions: permCityOptions } = useIndianLocations(formData.state);
  const { stateOptions: currStateOptions, cityOptions: currCityOptions } = useIndianLocations(formData.currentState);

  const [isSameAsPermanent, setIsSameAsPermanent] = useState(false);

  const handlePermStateChange = (newState: string) => {
    if (newState !== formData.state) {
      updateField("state", newState);
      updateField("city", ""); 
      if (isSameAsPermanent) {
        updateField("currentState", newState);
        updateField("currentCity", "");
      }
    }
  };

  const handlePermCityChange = (newCity: string) => {
    updateField("city", newCity);
    if (isSameAsPermanent) updateField("currentCity", newCity);
  };

  const handleCurrStateChange = (newState: string) => {
    if (newState !== formData.currentState) {
      updateField("currentState", newState);
      updateField("currentCity", ""); 
    }
  };

  const toggleSameAddress = (value: boolean) => {
    setIsSameAsPermanent(value);
    if (value) {
      updateField("currentAddress", formData.permanentAddress);
      updateField("currentState", formData.state);
      updateField("currentCity", formData.city);
      updateField("currentPinCode", formData.pinCode);
    } else {
      updateField("currentAddress", "");
      updateField("currentState", "");
      updateField("currentCity", "");
      updateField("currentPinCode", "");
    }
  };

  return (
    <View>
      <FormSection title="Permanent Address">
        <Input
          label="Address"
          value={formData.permanentAddress}
          error={errors.permanentAddress}
          onChangeText={(text) => {
            updateField("permanentAddress", text);
            if (isSameAsPermanent) updateField("currentAddress", text);
          }}
          autoCapitalize="characters"
          multiline
        />

        <SearchableDropdown
          label="State"
          placeholder="Select State"
          value={formData.state}
          error={errors.state}
          options={permStateOptions}
          onSelect={handlePermStateChange}
        />

        <SearchableDropdown
          label="City"
          placeholder="Select City"
          value={formData.city}
          error={errors.city}
          options={permCityOptions}
          onSelect={handlePermCityChange}
          disabled={!formData.state}
        />

        <Input
          label="PIN Code"
          value={formData.pinCode}
          error={errors.pinCode}
          onChangeText={(text) => {
            const val = allowOnlyNumbers(text);
            updateField("pinCode", val);
            if (isSameAsPermanent) updateField("currentPinCode", val);
          }}
          keyboardType="numeric"
          maxLength={6}
        />

        <Input
          label="Police Station"
          value={formData.permanentPoliceStation}
          error={errors.permanentPoliceStation}
          onChangeText={(text) => updateField("permanentPoliceStation", text)}
          autoCapitalize="characters"
        />
      </FormSection>

      <FormSection title="Current Address">
        <View style={styles.switchContainer}>
          <Text style={styles.switchLabel}>Same as Permanent Address</Text>
          <Switch
            value={isSameAsPermanent}
            onValueChange={toggleSameAddress}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>

        {!isSameAsPermanent && (
          <View style={styles.currentAddressContainer}>
            <Input
              label="Address"
              value={formData.currentAddress}
              error={errors.currentAddress}
              onChangeText={(text) => updateField("currentAddress", text)}
              autoCapitalize="characters"
              multiline
            />

            <SearchableDropdown
              label="State"
              placeholder="Select State"
              value={formData.currentState}
              error={errors.currentState}
              options={currStateOptions}
              onSelect={handleCurrStateChange}
            />

            <SearchableDropdown
              label="City"
              placeholder="Select City"
              value={formData.currentCity}
              error={errors.currentCity}
              options={currCityOptions}
              onSelect={(val) => updateField("currentCity", val)}
              disabled={!formData.currentState}
            />

            <Input
              label="PIN Code"
              value={formData.currentPinCode}
              error={errors.currentPinCode}
              onChangeText={(text) => updateField("currentPinCode", allowOnlyNumbers(text))}
              keyboardType="numeric"
              maxLength={6}
            />
          </View>
        )}
      </FormSection>
    </View>
  );
}

const styles = StyleSheet.create({
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  switchLabel: {
    fontSize: typography.fontSize.sm,
    color: colors.text,
    fontWeight: typography.fontWeight.medium,
  },
  currentAddressContainer: {
    marginTop: spacing.xs,
  }
});