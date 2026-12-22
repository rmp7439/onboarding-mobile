import { Redirect, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { OnboardingProvider } from '../../src/context/OnboardingContext';
import { Session } from '../../src/utils/Session';
import { colors } from '../../src/theme';

export default function OnboardingLayout() {
  const [owner, setOwner] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let current = true;
    let changed = false;
    const unsubscribe = Session.subscribe(session => {
      changed = true;
      if (current) setOwner(session?.employeeId ?? null);
    });
    Session.getEmployeeSession().then(session => {
      if (current && !changed) setOwner(session?.employeeId ?? null);
    }).catch(() => {
      if (current && !changed) setOwner(null);
    });
    return () => { current = false; unsubscribe(); };
  }, []);

  if (owner === undefined) return <View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator color={colors.primary} /></View>;
  if (!owner) return <Redirect href="/(auth)/login" />;
  return (
    <OnboardingProvider key={owner} ownerId={owner}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="home" />
        <Stack.Screen name="new-guard" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="my-applications" />
        <Stack.Screen name="my-profile" />
      </Stack>
    </OnboardingProvider>
  );
}
