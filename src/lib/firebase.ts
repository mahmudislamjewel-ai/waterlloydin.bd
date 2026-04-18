import { initializeApp } from 'firebase/app';
import { getFirestore, collection, query, where, getDocs, orderBy, onSnapshot } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const readingsRef = collection(db, 'waterReadings');

export interface WaterReading {
  id: string;
  username: string;
  lat: number;
  lon: number;
  ph: number;
  tds: number;
  turbidity: number;
  temperature: number;
  qualityScore: number;
  visibility: 'public';
  createdAt: any; // Can be string or Timestamp
}

export async function fetchPublicReadings() {
  const q = query(readingsRef, where('visibility', '==', 'public'), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WaterReading));
}
