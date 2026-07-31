import React, { useRef } from 'react';
import { View, TextInput } from 'react-native';
import { Input } from '../../index';
import { FormSection } from '../FormSection';
import { EmployeeFormData } from '../../../types/EmployeeForm';

interface StepProps {
  formData: EmployeeFormData;
  updateField: (field: keyof EmployeeFormData, value: string) => void;
  errors: Partial<Record<keyof EmployeeFormData | string, string>>;
}

export function DocumentsStep({ formData, updateField, errors }: StepProps) {
  const panRef = useRef<TextInput>(null);
  const uanRef = useRef<TextInput>(null);
  const esicRef = useRef<TextInput>(null);
  const dlRef = useRef<TextInput>(null);

  return (
    <View>
      <FormSection title="Government Documents">
        <Input
          label="Aadhaar Number"
          value={formData.aadhaarNumber}
          error={errors.aadhaarNumber}
          onChangeText={(text) => updateField('aadhaarNumber', text.replace(/\D/g, '').substring(0, 12))}
          keyboardType="number-pad"
          maxLength={12}
          returnKeyType="next"
          onSubmitEditing={() => panRef.current?.focus()}
          submitBehavior="submit"
        />
        
        <Input
          ref={panRef}
          label="PAN Number"
          value={formData.panNumber}
          error={errors.panNumber}
          onChangeText={(text) => updateField('panNumber', text.toUpperCase())}
          autoCapitalize="characters"
          returnKeyType="next"
          onSubmitEditing={() => uanRef.current?.focus()}
          submitBehavior="submit"
        />
        
        <Input
          ref={uanRef}
          label="UAN Number"
          value={formData.uanNumber}
          error={errors.uanNumber}
          onChangeText={(text) => updateField('uanNumber', text)}
          keyboardType="number-pad"
          returnKeyType="next"
          onSubmitEditing={() => esicRef.current?.focus()}
          submitBehavior="submit"
        />
        
        <Input 
          ref={esicRef}
          label="ESIC Number" 
          value={formData.esicNumber}
          error={errors.esicNumber} 
          onChangeText={(text) => updateField('esicNumber', text)} 
          keyboardType="default"
          returnKeyType="next"
          onSubmitEditing={() => dlRef.current?.focus()}
          submitBehavior="submit"
        />

        <Input 
          ref={dlRef}
          label="Driving Licence" 
          value={formData.drivingLicence}
          error={errors.drivingLicence} 
          onChangeText={(text) => updateField('drivingLicence', text)} 
          keyboardType="default"
          returnKeyType="done"
        />
      </FormSection>
    </View>
  );
}