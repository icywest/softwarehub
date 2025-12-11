import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { AuthContext } from '../AuthContext';

const RegisterScreen = ({ navigation }) => {
  const { control, handleSubmit, formState: { errors } } = useForm();
  const [serverError, setServerError] = useState('');
  const { register } = useContext(AuthContext);

  const onSubmit = async (data) => {
    setServerError('');
    try {
      const success = await register(data.name, data.email, data.password);

      if (success) {
        Alert.alert('Success', 'User registered successfully');
        navigation.navigate('Login');
      } else {
        setServerError(
          'Unable to register. Please check your internet connection or try again later.'
        );
      }
    } catch (error) {
      console.error('Error registering user:', error);
      const errorMessage = error.response?.data?.error || 'Something went wrong';
      setServerError(errorMessage);
    }
  };

  return (
    <View style={styles.container}>

      {/* LOGO */}
      <Image
        source={require('../assets/whitesc.png')}
        style={styles.logo}
        resizeMode="contain"
        accessibilityLabel="App logo"
        width={200}
        height={200}
      />

      {/* BRANDING TITLE */}
      <Text style={styles.title}>SC Hub</Text>
      <Text style={styles.subtitle}>Create your account</Text>

      {/* FULL NAME */}
      <Controller
        control={control}
        name="name"
        rules={{ required: 'Full name is required' }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            placeholder="Full Name"
            placeholderTextColor="#8991fa"
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      {errors.name && <Text style={styles.error}>{errors.name.message}</Text>}

      {/* EMAIL */}
      <Controller
        control={control}
        name="email"
        rules={{
          required: 'Email is required',
          pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
        }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            style={[styles.input, errors.email && styles.inputError]}
            placeholder="Email"
            placeholderTextColor="#8991fa"
            keyboardType="email-address"
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      {errors.email && <Text style={styles.error}>{errors.email.message}</Text>}

      {/* PASSWORD */}
      <Controller
        control={control}
        name="password"
        rules={{
          required: 'Password is required',
          minLength: { value: 6, message: 'Password must be at least 6 characters' },
        }}
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            style={[styles.input, errors.password && styles.inputError]}
            placeholder="Password"
            placeholderTextColor="#8991fa"
            secureTextEntry
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      {errors.password && <Text style={styles.error}>{errors.password.message}</Text>}

      {/* SERVER ERROR */}
      {serverError ? <Text style={styles.serverError}>{serverError}</Text> : null}

      {/* REGISTER BTN */}
      <TouchableOpacity style={styles.button} onPress={handleSubmit(onSubmit)}>
        <Text style={styles.buttonText}>Register</Text>
      </TouchableOpacity>

      {/* LINK TO LOGIN */}
      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.link}>Already registered? Login</Text>
      </TouchableOpacity>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  logo: {
    width: 120,
    height: 120,
    marginBottom: 16,
  },

  title: {
    fontSize: 32,
    color: '#e5e5e5',
    marginBottom: 4,
    fontFamily: 'SpaceMono-Bold',
    letterSpacing: 1,
  },

  subtitle: {
    fontSize: 14,
    color: '#8991fa',
    marginBottom: 24,
    textAlign: 'center',
    fontFamily: 'Roboto-Regular',
  },

  input: {
    width: '100%',
    height: 50,
    borderWidth: 1,
    borderColor: '#8991fa',
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: '#e5e5e5',
    marginBottom: 10,
    color: '#1a1a1a',
    fontFamily: 'Helvetica',
    fontSize: 14,
  },

  inputError: {
    borderColor: '#f28500',
  },

  error: {
    width: '100%',
    color: '#f28500',
    marginBottom: 6,
    fontSize: 12,
    fontFamily: 'Helvetica',
  },

  serverError: {
    width: '100%',
    color: '#f28500',
    marginBottom: 10,
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'Roboto-Medium',
  },

  button: {
    width: '100%',
    height: 52,
    backgroundColor: '#3c49f6',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
    marginTop: 8,
    marginBottom: 4,
    shadowColor: '#3c49f6',
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 10,
    elevation: 4,
  },

  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontFamily: 'Roboto-Medium',
  },

  link: {
    color: '#f28500',
    fontSize: 14,
    marginTop: 8,
    fontFamily: 'Roboto-Regular',
  },
});

export default RegisterScreen;
