import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Platform,
  Animated,
  useWindowDimensions,
  Keyboard,
  Easing,
  Alert,
  ActivityIndicator,
  Text,
} from "react-native";
import { useRouter } from "expo-router";
import { Screen, SectionTitle, Button } from "../../../src/components";
import { ProgressIndicator } from "../../../src/components/onboarding/ProgressIndicator";
import { EmploymentStep } from "../../../src/components/onboarding/steps/EmploymentStep";
import { PersonalStep } from "../../../src/components/onboarding/steps/PersonalStep";
import { DocumentsStep } from "../../../src/components/onboarding/steps/DocumentsStep";
import { AddressStep } from "../../../src/components/onboarding/steps/AddressStep";
import { BankNomineeStep } from "../../../src/components/onboarding/steps/BankNomineeStep";
import { EmergencyContactStep } from "../../../src/components/onboarding/steps/EmergencyContactStep";
import { useOnboarding } from "../../../src/context/OnboardingContext";
import { useEmployeeForm } from "../../../src/hooks/useEmployeeForm";
import { colors, spacing } from "../../../src/theme";
import { lightImpact, warning } from "../../../src/utils/haptics";
import { registrationDraft, isDraftStorageAvailable } from "../../../src/drafts/registrationDraft";
import type { EmployeeFormData } from "../../../src/types/EmployeeForm";
import type { RegistrationDraft } from "../../../src/drafts/draftStore";

const TOTAL_STEPS = 6;

const MemoizedStep = React.memo(
  ({ isActive, children, scrollRef, stepWidth }: any) => {
    return (
      <ScrollView
        ref={scrollRef}
        style={{ width: stepWidth }}
        contentContainerStyle={styles.stepScrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    );
  },
  (prev, next) => {
    if (!prev.isActive && !next.isActive) return true;
    if (prev.isActive !== next.isActive) return false;
    return false;
  },
);
MemoizedStep.displayName = "MemoizedStep";

type DraftEntry = { draft: RegistrationDraft | null; revision: number };

export default function EmployeeDetailsScreen() {
  const router = useRouter();
  const { data, ownerId } = useOnboarding();
  const [entry, setEntry] = useState<DraftEntry | null>(null);
  const [selected, setSelected] = useState(false);
  const [available, setAvailable] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [discarding, setDiscarding] = useState(false);
  const isEdit = data.isEditMode;

  useEffect(() => {
    if (isEdit) return;
    let mounted = true;
    isDraftStorageAvailable().then(async supported => {
      if (!supported) {
        if (Platform.OS !== "web") throw new Error("Secure storage unavailable");
        if (mounted) {
          setAvailable(false);
          setEntry({ draft: null, revision: 0 });
          setSelected(true);
        }
        return;
      }
      const result = await registrationDraft.open(ownerId);
      if (mounted) {
        setEntry(result);
        setSelected(!result.draft);
        setLoadError(false);
      }
    }).catch(() => { if (mounted) setLoadError(true); });
    return () => { mounted = false; };
  }, [ownerId, isEdit, attempt]);

  const discard = () => Alert.alert(
    "Discard saved registration?",
    entry?.draft?.submissionStarted
      ? "This clears only the local draft. Any employee record already sent to the server is not deleted. Check My Applications before starting again."
      : "Saved employee details will be permanently removed from this device.",
    [
      { text: "Cancel", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: async () => {
        setDiscarding(true);
        try {
          await registrationDraft.clear(ownerId);
          setEntry(await registrationDraft.open(ownerId));
          setSelected(true);
        } catch {
          Alert.alert("Unable to discard draft", "Please try again. A new registration has not been started.");
        } finally { setDiscarding(false); }
      } },
    ],
  );

  if (isEdit) return <EmployeeDetailsForm />;
  if (loadError) return (
    <Screen>
      <SectionTitle title="Unable to access saved registration" />
      <Text style={styles.draftMessage}>Secure draft storage could not be opened. No saved information has been overwritten.</Text>
      <Button title="Retry" onPress={() => { setLoadError(false); setAttempt(n => n + 1); }} />
      <Button title="Back" variant="outline" onPress={() => router.back()} />
    </Screen>
  );
  if (!entry) return <Screen><ActivityIndicator color={colors.primary} /></Screen>;
  if (!selected && entry.draft) return (
    <Screen>
      <SectionTitle title={entry.draft.submissionStarted ? "Submission may be incomplete" : "Unfinished Application"} />
      <Text style={styles.draftMessage}>
        {entry.draft.submissionStarted
          ? "Submission was started previously. Check My Applications before registering again. Recovery of partially uploaded applications is not yet supported."
          : "Your employee details were saved on this device. Continue where you left off. You will need to select the photo and documents again."}
      </Text>
      {!entry.draft.submissionStarted && <Button title="Continue Application" onPress={() => setSelected(true)} disabled={discarding} />}
      <Button title="Discard Draft and Start New" variant="outline" onPress={discard} disabled={discarding} />
      <Button title="Back" variant="outline" onPress={() => router.back()} disabled={discarding} />
    </Screen>
  );
  return <EmployeeDetailsForm initialDraft={entry.draft} draftRevision={available ? entry.revision : undefined} draftUnavailable={!available} />;
}

function EmployeeDetailsForm({ initialDraft, draftRevision, draftUnavailable }: {
  initialDraft?: RegistrationDraft | null;
  draftRevision?: number;
  draftUnavailable?: boolean;
}) {
  const router = useRouter();
  const { updateData, ownerId, data } = useOnboarding();
  const { formData, updateField: updateFormField, errors, validateStep } = useEmployeeForm(initialDraft?.form);
  const [lastSave, setLastSave] = useState<{ form: EmployeeFormData; step: number; saved: boolean } | null>(null);
  const transitioning = useRef(false);
  const [advancing, setAdvancing] = useState(false);
  const updateField = useCallback((field: keyof EmployeeFormData, value: string) => {
    if (!transitioning.current) updateFormField(field, value);
  }, [updateFormField]);

  const { width } = useWindowDimensions();
  const stepWidth = width - spacing.md * 2;

  const [currentStep, setCurrentStep] = useState(initialDraft?.step ?? 1);
  const [slideAnim] = useState(() => new Animated.Value(-((initialDraft?.step ?? 1) - 1) * stepWidth));

  const savePending = lastSave?.form !== formData || lastSave?.step !== currentStep;
  const saveError = !savePending && lastSave?.saved === false;

  // Persist committed form changes, not the photo/document context. No debounce:
  // backgrounding or rapidly leaving a step should not cancel a scheduled save.
  useEffect(() => {
    if (draftRevision === undefined) return;
    let current = true;
    registrationDraft.save(ownerId, draftRevision, formData, currentStep)
      .then(saved => { if (current) setLastSave({ form: formData, step: currentStep, saved }); })
      .catch(() => { if (current) setLastSave({ form: formData, step: currentStep, saved: false }); });
    return () => { current = false; };
  }, [ownerId, draftRevision, formData, currentStep]);

  const persist = useCallback(async (step: number) => {
    if (draftRevision === undefined) return true;
    try {
      const saved = await registrationDraft.save(ownerId, draftRevision, formData, step);
      setLastSave({ form: formData, step: saved ? step : currentStep, saved });
      return saved;
    } catch {
      setLastSave({ form: formData, step: currentStep, saved: false });
      return false;
    }
  }, [draftRevision, ownerId, formData, currentStep]);
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  const scrollRefs = useRef<(ScrollView | null)[]>([]);

  const handleFinalSubmit = useCallback(() => {
    updateData({
      employment: {
        joiningDate: formData.dateOfJoining,
        unit: formData.unitSite,
      },
      personal: {
        firstName: formData.firstName,
        surname: formData.surname,
        fatherName: formData.fatherName,
        husbandName: formData.husbandName,
        motherName: formData.motherName,
        gender: formData.gender,
        dob: formData.dateOfBirth,
        mobile: formData.mobileNumber,
        bloodGroup: formData.bloodGroup,
        maritalStatus: formData.maritalStatus,
        highestEducation: formData.highestEducation,
      },
      identity: {
        aadhaar: formData.aadhaarNumber,
        pan: formData.panNumber,
        uan: formData.uanNumber,
        esic: formData.esicNumber,
        drivingLicence: formData.drivingLicence,
      },
      address: {
        permanent: formData.permanentAddress,
        current: formData.currentAddress,
        city: formData.city,
        state: formData.state,
        pinCode: formData.pinCode,
        permanentPoliceStation: formData.permanentPoliceStation,
        currentCity: formData.currentCity,
        currentState: formData.currentState,
        currentPinCode: formData.currentPinCode,
      },
      bank: {
        bankName: formData.bankName,
        accountHolderName: formData.accountHolderName,
        accountNumber: formData.accountNumber,
        ifsc: formData.ifscCode,
        micr: formData.micrCode,
      },
      nominee: {
        name: formData.nomineeName,
        relation: formData.nomineeRelation,
        mobile: formData.nomineeMobile,
      },
      emergencyContact: {
        name: formData.em1Name,
        relation: formData.em1Relation,
        mobile: formData.em1Mobile,
      },
    });

    router.push("/(onboarding)/new-guard/capture-photo");
  }, [formData, updateData, router]);

  const handleNextStep = useCallback(async () => {
    if (transitioning.current) return;
    Keyboard.dismiss();

    if (!validateStep(currentStep)) {
      warning();
      return;
    }

    // Recheck previous steps for resumed registrations; assigned unit rules can change.
    if (currentStep === TOTAL_STEPS && !data.isEditMode) {
      for (let step = 1; step < TOTAL_STEPS; step++) {
        if (!validateStep(step)) {
          setCurrentStep(step);
          slideAnim.setValue(-(step - 1) * stepWidth);
          warning();
          return;
        }
      }
    }
    transitioning.current = true;
    setAdvancing(true);
    const saved = await persist(Math.min(currentStep + 1, TOTAL_STEPS));
    transitioning.current = false;
    setAdvancing(false);
    if (!saved) {
      Alert.alert("Draft not saved", "Please retry before continuing.");
      return;
    }
    lightImpact();

    if (currentStep < TOTAL_STEPS) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);

      scrollRefs.current[nextStep - 1]?.scrollTo({ y: 0, animated: false });

      Animated.timing(slideAnim, {
        toValue: -(nextStep - 1) * stepWidth,
        duration: 350,
        easing: Easing.out(Easing.poly(3)),
        useNativeDriver: true,
      }).start();
    } else {
      handleFinalSubmit();
    }
  }, [currentStep, stepWidth, slideAnim, validateStep, handleFinalSubmit, persist, data.isEditMode]);

  const handlePrevStep = useCallback(() => {
    if (transitioning.current) return;
    Keyboard.dismiss();

    if (currentStep > 1) {
      lightImpact();
      const prevStep = currentStep - 1;
      setCurrentStep(prevStep);

      Animated.timing(slideAnim, {
        toValue: -(prevStep - 1) * stepWidth,
        duration: 350,
        easing: Easing.out(Easing.poly(3)),
        useNativeDriver: true,
      }).start();
    }
  }, [currentStep, stepWidth, slideAnim]);

  const renderStep = (index: number, Component: React.ReactNode) => (
    <MemoizedStep
      key={index}
      isActive={currentStep === index + 1}
      scrollRef={(el: any) => {
        scrollRefs.current[index] = el;
      }}
      stepWidth={stepWidth}
    >
      {Component}
    </MemoizedStep>
  );

  return (
    <Screen scrollable={false} style={styles.container}>
      <View style={styles.headerContainer}>
        <SectionTitle
          title="Employee Registration"
          subtitle={`Step ${currentStep} of ${TOTAL_STEPS}`}
          style={styles.mainHeader}
        />
        <ProgressIndicator currentStep={currentStep} totalSteps={TOTAL_STEPS} />
        {draftUnavailable && <Text style={styles.draftMessage}>Draft recovery is unavailable on web. Keep this screen open until you finish.</Text>}
        {draftRevision !== undefined && <Text accessibilityLiveRegion="polite" style={[styles.draftStatus, saveError && { color: colors.error }]}>
          {saveError ? "Draft not saved — edit a field or tap Continue to retry." : savePending ? "Saving draft…" : "Draft saved on this device"}
        </Text>}
      </View>

      <View style={styles.sliderWrapper} pointerEvents={advancing ? "none" : "auto"}>
        <Animated.View
          style={[
            styles.stepsContainer,
            {
              width: stepWidth * TOTAL_STEPS,
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          {renderStep(
            0,
            <EmploymentStep
              formData={formData}
              updateField={updateField}
              currentYear={currentYear}
              errors={errors}
            />,
          )}
          {renderStep(
            1,
            <PersonalStep
              formData={formData}
              updateField={updateField}
              errors={errors}
            />,
          )}
          {renderStep(
            2,
            <DocumentsStep
              formData={formData}
              updateField={updateField}
              errors={errors}
            />,
          )}
          {renderStep(
            3,
            <AddressStep
              formData={formData}
              updateField={updateField}
              errors={errors}
            />,
          )}
          {renderStep(
            4,
            <BankNomineeStep
              formData={formData}
              updateField={updateField}
              errors={errors}
            />,
          )}
          {renderStep(
            5,
            <EmergencyContactStep
              formData={formData}
              updateField={updateField}
              errors={errors}
            />,
          )}
        </Animated.View>
      </View>

      <View style={styles.footer}>
        {currentStep > 1 && (
          <Button
            title="Back"
            variant="outline"
            onPress={handlePrevStep}
            disabled={advancing}
            style={[styles.actionBtn, styles.backBtn]}
          />
        )}
        <Button
          title={currentStep === TOTAL_STEPS ? "Submit Details" : "Continue"}
          onPress={handleNextStep}
          disabled={advancing}
          style={styles.actionBtn}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  draftMessage: { color: colors.text, marginBottom: spacing.md },
  draftStatus: { color: colors.textSecondary, fontSize: 12, marginTop: spacing.xs },
  headerContainer: { paddingBottom: spacing.sm },
  mainHeader: { marginBottom: spacing.xs },
  sliderWrapper: {
    flex: 1,
    overflow: "hidden",
  },
  stepsContainer: {
    flexDirection: "row",
    flex: 1,
  },
  stepScrollContent: {
    flexGrow: 1,
    paddingBottom: spacing["2xl"],
  },
  footer: {
    flexDirection: "row",
    gap: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: Platform.OS === "ios" ? spacing.xl : spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionBtn: { flex: 1 },
  backBtn: { flex: 0.5 },
});