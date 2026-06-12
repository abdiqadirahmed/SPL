import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

// eslint-disable-next-line import/namespace
const IMAGES_DIR = FileSystem.documentDirectory + 'app_images/';

export const initImageDir = async () => {
    const dirInfo = await FileSystem.getInfoAsync(IMAGES_DIR);
    if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(IMAGES_DIR, { intermediates: true });
    }
};

export const saveImageToDisk = async (uri: string): Promise<string> => {
    try {
        await initImageDir();
        const filename = new Date().getTime() + '-' + uri.split('/').pop();
        const dest = IMAGES_DIR + filename;
        await FileSystem.copyAsync({
            from: uri,
            to: dest,
        });
        return dest;
    } catch (e) {
        console.error("Error saving image:", e);
        return uri; // fallback to original if error
    }
};

export const pickImage = async (): Promise<string | null> => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
        alert('Sorry, we need camera roll permissions to make this work!');
        return null;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
        const localUri = await saveImageToDisk(result.assets[0].uri);
        return localUri;
    }

    return null;
};
