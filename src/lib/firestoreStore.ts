import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { validateGoogleAnalyticsId } from './zyqoraLogic';

export interface UserProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  plan: 'free' | 'pro' | 'ultimate';
  role: 'user' | 'admin';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPreferencesDoc {
  userId: string;
  language: string;
  timezone: string;
  defaultModel: string;
  theme: 'obsidian' | 'cosmic-purple';
  animationIntensity: 'full' | 'balanced' | 'minimal';
  reducedMotion: boolean;
  responseTone?: string;
  emailNotifications: boolean;
  productAnnouncements: boolean;
  updatedAt?: Timestamp;
}

export interface ConversationDoc {
  id: string;
  userId: string;
  title: string;
  model: string;
  isFavorite: boolean;
  messageCount: number;
  lastMessagePreview?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MessageDoc {
  id: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  model?: string;
  attachmentName?: string;
  tokenEstimate?: number;
  createdAt?: Timestamp;
}

export interface UploadedFileDoc {
  id: string;
  userId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  extractedText: string;
  summary?: string;
  createdAt?: Timestamp;
}

export interface GeneratedImageDoc {
  id: string;
  userId: string;
  prompt: string;
  enhancedPrompt?: string;
  style: string;
  aspectRatio: string;
  status: 'completed' | 'prompt-only' | 'unavailable';
  imageUrl?: string;
  createdAt?: Timestamp;
}

export interface SubscriptionDoc {
  userId: string;
  plan: 'free' | 'pro' | 'ultimate';
  billingCycle: 'monthly' | 'yearly';
  status: 'active' | 'canceled' | 'pending';
  dailyLimit: number;
  updatedAt?: Timestamp;
}

export interface UsageRecordDoc {
  id: string;
  userId: string;
  tool: string;
  model: string;
  tokensUsed: number;
  createdAt?: Timestamp;
}

export interface NotificationDoc {
  id: string;
  userId: string;
  title: string;
  body: string;
  read: boolean;
  createdAt?: Timestamp;
}

export interface PublicAnalyticsConfigDoc {
  id: 'analytics';
  measurementId: string;
  enabled: boolean;
  updatedAt?: Timestamp;
}

export function makeId(prefix = 'id'): string {
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  return `${prefix}_${rand}`;
}

export async function ensureUserDocuments(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
}): Promise<{
  profile: UserProfileDoc;
  preferences: UserPreferencesDoc;
  subscription: SubscriptionDoc;
}> {
  const userPath = `users/${params.uid}`;
  const prefPath = `user_preferences/${params.uid}`;
  const subPath = `subscriptions/${params.uid}`;

  let profileSnap;
  try {
    profileSnap = await getDoc(doc(db, 'users', params.uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  let profile: UserProfileDoc;
  if (!profileSnap.exists()) {
    const isRootAdmin = params.email.toLowerCase() === 'hasrox0@gmail.com';
    const newProfile: UserProfileDoc = {
      uid: params.uid,
      displayName: params.displayName || params.email.split('@')[0] || 'Explorer',
      email: params.email,
      ...(params.photoURL ? { photoURL: params.photoURL } : {}),
      plan: 'free',
      role: isRootAdmin ? 'admin' : 'user',
    };
    try {
      await setDoc(doc(db, 'users', params.uid), {
        ...newProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }
    profile = newProfile;
  } else {
    profile = profileSnap.data() as UserProfileDoc;
  }

  let prefSnap;
  try {
    prefSnap = await getDoc(doc(db, 'user_preferences', params.uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, prefPath);
  }

  let preferences: UserPreferencesDoc;
  if (!prefSnap.exists()) {
    const defaultPref: UserPreferencesDoc = {
      userId: params.uid,
      language: 'English (US)',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      defaultModel: 'gemini-4-hydrogen',
      theme: 'obsidian',
      animationIntensity: 'full',
      reducedMotion: false,
      responseTone: 'balanced',
      emailNotifications: true,
      productAnnouncements: true,
    };
    try {
      await setDoc(doc(db, 'user_preferences', params.uid), {
        ...defaultPref,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, prefPath);
    }
    preferences = defaultPref;
  } else {
    preferences = prefSnap.data() as UserPreferencesDoc;
  }

  let subSnap;
  try {
    subSnap = await getDoc(doc(db, 'subscriptions', params.uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, subPath);
  }

  let subscription: SubscriptionDoc;
  if (!subSnap.exists()) {
    const defaultSub: SubscriptionDoc = {
      userId: params.uid,
      plan: 'free',
      billingCycle: 'monthly',
      status: 'active',
      dailyLimit: 100,
    };
    try {
      await setDoc(doc(db, 'subscriptions', params.uid), {
        ...defaultSub,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, subPath);
    }
    subscription = defaultSub;
  } else {
    subscription = subSnap.data() as SubscriptionDoc;
  }

  return { profile, preferences, subscription };
}

export async function updateUserProfile(
  uid: string,
  updates: { displayName: string; photoURL?: string }
) {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: updates.displayName.slice(0, 120),
      ...(updates.photoURL !== undefined ? { photoURL: updates.photoURL.slice(0, 500) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  prefs: Partial<Omit<UserPreferencesDoc, 'userId' | 'updatedAt'>>
) {
  const path = `user_preferences/${uid}`;
  try {
    await updateDoc(doc(db, 'user_preferences', uid), {
      ...prefs,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateUserSubscription(
  uid: string,
  sub: { plan: 'free' | 'pro' | 'ultimate'; billingCycle: 'monthly' | 'yearly'; dailyLimit: number }
) {
  const path = `subscriptions/${uid}`;
  try {
    await updateDoc(doc(db, 'subscriptions', uid), {
      plan: sub.plan,
      billingCycle: sub.billingCycle,
      status: 'active',
      dailyLimit: sub.dailyLimit,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function listUserConversations(uid: string): Promise<ConversationDoc[]> {
  const path = 'conversations';
  try {
    const q = query(
      collection(db, 'conversations'),
      where('userId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ConversationDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createConversation(params: {
  uid: string;
  title: string;
  model: string;
}): Promise<ConversationDoc> {
  const id = makeId('conv');
  const path = `conversations/${id}`;
  const docData: ConversationDoc = {
    id,
    userId: params.uid,
    title: params.title.slice(0, 160),
    model: params.model,
    isFavorite: false,
    messageCount: 0,
    lastMessagePreview: '',
  };
  try {
    await setDoc(doc(db, 'conversations', id), {
      ...docData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docData;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateConversationMeta(
  conversationId: string,
  updates: Partial<Pick<ConversationDoc, 'title' | 'model' | 'isFavorite' | 'messageCount' | 'lastMessagePreview'>>
) {
  const path = `conversations/${conversationId}`;
  try {
    await updateDoc(doc(db, 'conversations', conversationId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteConversation(conversationId: string) {
  const path = `conversations/${conversationId}`;
  try {
    await deleteDoc(doc(db, 'conversations', conversationId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function listConversationMessages(
  uid: string,
  conversationId: string
): Promise<MessageDoc[]> {
  const path = `conversations/${conversationId}/messages`;
  try {
    const q = query(
      collection(db, 'conversations', conversationId, 'messages'),
      where('userId', '==', uid),
      orderBy('createdAt', 'asc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MessageDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addMessage(params: {
  uid: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  model?: string;
  attachmentName?: string;
  tokenEstimate?: number;
}): Promise<MessageDoc> {
  const id = makeId('msg');
  const path = `conversations/${params.conversationId}/messages/${id}`;
  const msg: MessageDoc = {
    id,
    conversationId: params.conversationId,
    userId: params.uid,
    role: params.role,
    content: params.content.slice(0, 32000),
    ...(params.model ? { model: params.model } : {}),
    ...(params.attachmentName ? { attachmentName: params.attachmentName.slice(0, 200) } : {}),
    ...(typeof params.tokenEstimate === 'number' ? { tokenEstimate: params.tokenEstimate } : {}),
  };
  try {
    await setDoc(doc(db, 'conversations', params.conversationId, 'messages', id), {
      ...msg,
      createdAt: serverTimestamp(),
    });
    return msg;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listUserFiles(uid: string): Promise<UploadedFileDoc[]> {
  const path = 'uploaded_files';
  try {
    const q = query(
      collection(db, 'uploaded_files'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UploadedFileDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveUploadedFile(params: {
  uid: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  extractedText: string;
  summary: string;
}): Promise<UploadedFileDoc> {
  const id = makeId('file');
  const path = `uploaded_files/${id}`;
  const record: UploadedFileDoc = {
    id,
    userId: params.uid,
    fileName: params.fileName.slice(0, 200),
    mimeType: params.mimeType.slice(0, 120),
    sizeBytes: params.sizeBytes,
    extractedText: params.extractedText.slice(0, 80000),
    summary: params.summary.slice(0, 8000),
  };
  try {
    await setDoc(doc(db, 'uploaded_files', id), {
      ...record,
      createdAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteUploadedFile(fileId: string) {
  const path = `uploaded_files/${fileId}`;
  try {
    await deleteDoc(doc(db, 'uploaded_files', fileId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function listGeneratedImages(uid: string): Promise<GeneratedImageDoc[]> {
  const path = 'generated_images';
  try {
    const q = query(
      collection(db, 'generated_images'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as GeneratedImageDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveGeneratedImageSession(params: {
  uid: string;
  prompt: string;
  enhancedPrompt?: string;
  style: string;
  aspectRatio: string;
  status: 'completed' | 'prompt-only' | 'unavailable';
}): Promise<GeneratedImageDoc> {
  const id = makeId('img');
  const path = `generated_images/${id}`;
  const record: GeneratedImageDoc = {
    id,
    userId: params.uid,
    prompt: params.prompt.slice(0, 2000),
    ...(params.enhancedPrompt ? { enhancedPrompt: params.enhancedPrompt.slice(0, 4000) } : {}),
    style: params.style.slice(0, 64),
    aspectRatio: params.aspectRatio.slice(0, 16),
    status: params.status,
  };
  try {
    await setDoc(doc(db, 'generated_images', id), {
      ...record,
      createdAt: serverTimestamp(),
    });
    return record;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function recordUsage(params: {
  uid: string;
  tool: string;
  model: string;
  tokensUsed: number;
}) {
  const id = makeId('use');
  const path = `usage_records/${id}`;
  try {
    await setDoc(doc(db, 'usage_records', id), {
      id,
      userId: params.uid,
      tool: params.tool.slice(0, 64),
      model: params.model.slice(0, 64),
      tokensUsed: Math.max(0, Math.min(1000000, Math.round(params.tokensUsed))),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listUserUsage(uid: string): Promise<UsageRecordDoc[]> {
  const path = 'usage_records';
  try {
    const q = query(
      collection(db, 'usage_records'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UsageRecordDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function submitContactMessage(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const id = makeId('contact');
  const path = `contact_messages/${id}`;
  try {
    await setDoc(doc(db, 'contact_messages', id), {
      id,
      name: params.name.slice(0, 120),
      email: params.email.slice(0, 200),
      subject: params.subject.slice(0, 160),
      message: params.message.slice(0, 4000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function exportAllUserData(uid: string) {
  const [profile, prefs, sub, convs, files, images, usage] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    getDoc(doc(db, 'user_preferences', uid)),
    getDoc(doc(db, 'subscriptions', uid)),
    listUserConversations(uid),
    listUserFiles(uid),
    listGeneratedImages(uid),
    listUserUsage(uid),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    profile: profile.exists() ? profile.data() : null,
    preferences: prefs.exists() ? prefs.data() : null,
    subscription: sub.exists() ? sub.data() : null,
    conversations: convs,
    uploadedFiles: files,
    imageSessions: images,
    usageRecords: usage,
  };
}

export async function getPublicAnalyticsConfig(): Promise<PublicAnalyticsConfigDoc | null> {
  const path = 'public_config/analytics';
  try {
    const snap = await getDoc(doc(db, 'public_config', 'analytics'));
    if (!snap.exists()) return null;
    return snap.data() as PublicAnalyticsConfigDoc;
  } catch (err) {
    console.warn(`Unable to load ${path}:`, err);
    return null;
  }
}

export async function savePublicAnalyticsConfig(params: {
  measurementId: string;
  enabled: boolean;
}): Promise<PublicAnalyticsConfigDoc> {
  const path = 'public_config/analytics';
  const check = validateGoogleAnalyticsId(params.measurementId);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid Google Analytics Measurement ID.');
  }

  const nextDoc: PublicAnalyticsConfigDoc = {
    id: 'analytics',
    measurementId: check.normalized,
    enabled: Boolean(params.enabled && check.normalized),
  };

  try {
    await setDoc(doc(db, 'public_config', 'analytics'), {
      ...nextDoc,
      updatedAt: serverTimestamp(),
    });
    return nextDoc;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
