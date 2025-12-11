import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { AuthContext } from '../AuthContext';

const LoginScreen = ({ navigation }) => {
  const { control, handleSubmit, formState: { errors } } = useForm();
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const { login } = useContext(AuthContext);

  const onSubmit = async (data) => {
    setServerError('');
    setLoading(true);

    try {
      const success = await login(data.email, data.password);
      if (success) {
        navigation.navigate('Home');
      } else {
        setServerError('Invalid email or password');
      }
    } catch (error) {
      console.error('Error logging in:', error);
      setServerError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Image
        source={require('../assets/bluesc.png')}
        style={styles.logo}
        accessibilityLabel="App logo"
        resizeMode="contain"
        width={200}
        height={200}
      />

      <Text style={styles.title}>SC Hub</Text>
      <Text style={styles.subtitle}>Welcome back, sign in to continue</Text>

      {/* Email */}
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

      {/* Password */}
      <Controller
        control={control}
        name="password"
        rules={{ required: 'Password is required' }}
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

      {/* Server error */}
      {serverError ? <Text style={styles.serverError}>{serverError}</Text> : null}

      {/* Offline mode message */}
      {isOffline && (
        <Text style={styles.offlineMessage}>You&apos;re connecting offline...</Text>
      )}

      {/* Login button */}
      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleSubmit(onSubmit)}
        disabled={loading}
      >
        <Text style={styles.buttonText}>Login</Text>
      </TouchableOpacity>

      {/* Loading indicator */}
      {loading && (
        <ActivityIndicator size="large" color="#f28500" style={styles.loading} />
      )}

      {/* Register Link */}
      <TouchableOpacity onPress={() => navigation.navigate('Register')}>
        <Text style={styles.link}>Don’t have an account? Register</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',        // dark background from brand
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
    fontFamily: 'SpaceMono-Bold',      // Titles - Space Mono
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 14,
    color: '#8991fa',                  // soft primary lighter
    marginBottom: 24,
    textAlign: 'center',
    fontFamily: 'Roboto-Regular',      // Large & accent text - Roboto
  },
  input: {
    width: '100%',
    height: 50,
    borderWidth: 1,
    borderColor: '#8991fa',            // subtle bluish border
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: '#e5e5e5',        // light input on dark bg
    marginBottom: 10,
    color: '#1a1a1a',
    fontFamily: 'Helvetica',           // Body - Helvetica
    fontSize: 14,
  },
  inputError: {
    borderColor: '#f28500',            // accent as error border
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
  offlineMessage: {
    marginBottom: 10,
    fontSize: 12,
    color: '#f28500',
    textAlign: 'center',
    fontFamily: 'Helvetica',
  },
  loading: {
    marginVertical: 16,
  },
  button: {
    width: '100%',
    height: 52,
    backgroundColor: '#3c49f6',        // main primary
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
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontFamily: 'Roboto-Medium',       // accent / CTA text
  },
  link: {
    color: '#f28500',                  // accent link
    fontSize: 14,
    marginTop: 8,
    fontFamily: 'Roboto-Regular',
  },
});

export default LoginScreen;
