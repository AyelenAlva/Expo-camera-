import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { useState, useRef } from 'react';
import { Button, StyleSheet, Text, TouchableOpacity, View, TextInput, ActivityIndicator, Alert } from 'react-native';

const API_REGISTER_URL = 'https://52ve8mm1q0ra.share.zrok.io/register';
const API_RECOGNIZE_URL = 'https://52ve8mm1q0ra.share.zrok.io/recognize';

export default function App() {
  const [facing, setFacing] = useState('front');
  const [permission, requestPermission] = useCameraPermissions();
  const [currentScreen, setCurrentScreen] = useState('main'); 
  const [cuil, setCuil] = useState('');
  const [inputCuil, setInputCuil] = useState(''); // Estado para login facial
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const cameraRef = useRef(null);

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Necesitamos tu permiso para acceder a la cámara.</Text>
        <Button onPress={requestPermission} title="Otorgar permiso" />
      </View>
    );
  }

  function toggleCameraFacing() {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  }

  const takePicture = async () => {
    if (cameraRef.current) {
      const options = { quality: 0.5, base64: true };
      const photo = await cameraRef.current.takePictureAsync(options);
      return photo;
    }
    return null;
  };

  const base64ToBlob = (base64, mimeType) => {
    const base64String = base64.split(',')[1] || base64;
    const byteCharacters = atob(base64String);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  };

  // -------- FUNCIONES --------
  const handleFacialLogin = async () => {
  setIsLoading(true);
  setMessage('');

  try {
    const photo = await takePicture();
    if (!photo) {
      setMessage('No se pudo tomar la foto.');
      setIsLoading(false);
      return;
    }

    const blobImage = base64ToBlob(photo.base64, 'image/jpeg');
    const formData = new FormData();
    formData.append('image', blobImage, 'photo.jpg');

    console.log('Enviando imagen...', blobImage);
    const response = await fetch(API_RECOGNIZE_URL, {
      method: 'POST',
      headers: { 'skip_zrok_interstitial': 'true' },
      body: formData,
    });
    console.log('Status HTTP:', response.status);

    const result = await response.json();
    console.log('API Response:', result);

    if (response.ok && result.matches && result.matches.length > 0) {
      setMessage(`¡Ingreso exitoso! Usuario: ${result.matches[0]}. Redirigiendo al panel...`);
      setTimeout(() => setCurrentScreen('dashboard'), 2000);
    } else {
      setMessage('No se encontró un registro facial para este usuario.');
    }
  } catch (error) {
    console.error(error);
    setMessage('Ocurrió un error al conectar con el servicio.');
  } finally {
    setIsLoading(false);
  }
};


  const handleFacialRegistration = async () => {
    if (!cuil) {
      setMessage('Por favor, ingresa tu CUIL.');
      return;
    }

    setIsLoading(true);
    setMessage('');

    try {
      const photo = await takePicture();
      if (!photo) {
        setMessage('No se pudo tomar la foto.');
        setIsLoading(false);
        return;
      }

      const blobImage = base64ToBlob(photo.base64, 'image/jpeg');
      const formData = new FormData();
      formData.append('cuil', cuil);
      formData.append('image', blobImage, 'photo.jpg');

      console.log('Enviando imagen...', blobImage);
      const response = await fetch(API_REGISTER_URL, {
        method: 'POST',
        headers: { 'skip_zrok_interstitial': 'true' },
        body: formData,
      });
      console.log('Status HTTP:', response.status);

      const result = await response.json();
      console.log('API Response:', result);

      if (response.ok) {
        setMessage('¡Registro facial exitoso! Ahora puedes ingresar con tu rostro.');
        setCuil('');
        setTimeout(() => setCurrentScreen('main'), 2000);
      } else {
        setMessage(result.message || 'Error en el registro facial.');
      }
    } catch (error) {
      console.error(error);
      setMessage('Ocurrió un error al conectar con el servicio.');
    } finally {
      setIsLoading(false);
    }
  };
  // -------- FIN FUNCIONES --------

  const renderScreen = () => {
    switch (currentScreen) {
      case 'main':
        return (
          <View style={styles.menuContainer}>
            <Text style={styles.title}>TP Final - Ingreso</Text>
            
            <TouchableOpacity style={styles.button} onPress={() => setCurrentScreen('facialLogin')}>
              <Text style={styles.buttonText}>Ingresar con Rostro</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.registerButton} onPress={() => setCurrentScreen('facialRegister')}>
              <Text style={styles.registerButtonText}>Registrar Rostro</Text>
            </TouchableOpacity>
            {message ? <Text style={styles.statusMessage}>{message}</Text> : null}
          </View>
        );

      case 'facialLogin':
        return (
          <View style={styles.container}>
            <Text style={styles.title}>Ingreso por Rostro</Text>
            
            <CameraView style={styles.camera} facing={facing} ref={cameraRef}>
              <View style={styles.buttonContainer}>
                <TouchableOpacity style={styles.flipButton} onPress={toggleCameraFacing}>
                  <Text style={styles.text}>Voltear Cámara</Text>
                </TouchableOpacity>
              </View>
            </CameraView>
            <TouchableOpacity style={styles.actionButton} onPress={handleFacialLogin} disabled={isLoading}>
              {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Capturar y Logear</Text>}
            </TouchableOpacity>
            {message ? <Text style={styles.statusMessage}>{message}</Text> : null}
            <TouchableOpacity style={styles.backButton} onPress={() => setCurrentScreen('main')}>
              <Text style={styles.backButtonText}>Volver al menú</Text>
            </TouchableOpacity>
          </View>
        );

      case 'facialRegister':
        return (
          <View style={styles.container}>
            <Text style={styles.title}>Registro Facial</Text>
            <TextInput
              style={styles.input}
              placeholder="Ingresa tu CUIL"
              value={cuil}
              onChangeText={setCuil}
              keyboardType="numeric"
            />
            <CameraView style={styles.camera} facing={facing} ref={cameraRef}>
              <View style={styles.buttonContainer}>
                <TouchableOpacity style={styles.flipButton} onPress={toggleCameraFacing}>
                  <Text style={styles.text}>Voltear Cámara</Text>
                </TouchableOpacity>
              </View>
            </CameraView>
            <TouchableOpacity style={styles.actionButton} onPress={handleFacialRegistration} disabled={isLoading}>
              {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Capturar y Registrar</Text>}
            </TouchableOpacity>
            {message ? <Text style={styles.statusMessage}>{message}</Text> : null}
            <TouchableOpacity style={styles.backButton} onPress={() => setCurrentScreen('main')}>
              <Text style={styles.backButtonText}>Volver al menú</Text>
            </TouchableOpacity>
          </View>
        );

      case 'dashboard':
        return (
          <View style={styles.dashboardContainer}>
            <Text style={styles.title}>¡Bienvenido al Panel!</Text>
            <Text style={styles.message}>Has ingresado exitosamente con reconocimiento facial.</Text>
            <TouchableOpacity style={styles.button} onPress={() => setCurrentScreen('main')}>
              <Text style={styles.buttonText}>Cerrar Sesión</Text>
            </TouchableOpacity>
          </View>
        );

      default:
        return null;
    }
  };

  return <View style={styles.container}>{renderScreen()}</View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f2f5', padding: 20 },
  menuContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', width: '100%' },
  dashboardContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', width: '100%' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, color: '#333' },
  message: { fontSize: 16, textAlign: 'center', marginBottom: 10, color: '#666' },
  statusMessage: { marginTop: 15, fontSize: 14, color: 'red', textAlign: 'center' },
  button: { backgroundColor: '#007bff', padding: 15, borderRadius: 8, width: '80%', alignItems: 'center', marginBottom: 10 },
  registerButton: { backgroundColor: '#28a745', padding: 15, borderRadius: 8, width: '80%', alignItems: 'center', marginBottom: 10 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  registerButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  backButton: { marginTop: 20 },
  backButtonText: { color: '#007bff', fontSize: 16 },
  camera: { width: '100%', height: 300, borderRadius: 10, overflow: 'hidden', marginTop: 20, marginBottom: 20 },
  buttonContainer: { flex: 1, backgroundColor: 'transparent', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', margin: 20 },
  flipButton: { padding: 10, borderRadius: 5, backgroundColor: 'rgba(0,0,0,0.5)' },
  text: { fontSize: 18, fontWeight: 'bold', color: 'white' },
  actionButton: { backgroundColor: '#007bff', padding: 15, borderRadius: 8, width: '80%', alignItems: 'center' },
  input: { height: 50, borderColor: '#ccc', borderWidth: 1, width: '80%', marginBottom: 15, paddingHorizontal: 15, borderRadius: 8, backgroundColor: '#fff' },
});
