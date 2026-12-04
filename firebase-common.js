// Shared Firebase module v1.0 — synthetic test data only.
import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import { getAuth, setPersistence, inMemoryPersistence, signInAnonymously, signInWithEmailAndPassword, signOut } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';
import { getFirestore, collection, addDoc, query, where, onSnapshot, getDocs, deleteDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js';
const config = {apiKey:'AIzaSyDzpRJgVcfGb70kMoUpPZJ-8NkiEE7M_MQ',authDomain:'school-trainers.firebaseapp.com',projectId:'school-trainers',appId:'1:399767445743:web:bf82bf5ab7c0b9716bbb1a'};
const teacherUid = 'gtn6cJwhkSMsIZenNwQFhWhyTeq1';
const app = getApps().some(a => a.name === 'school-trainers-common') ? getApp('school-trainers-common') : initializeApp(config, 'school-trainers-common');
const auth = getAuth(app);
const db = getFirestore(app);
const ready = setPersistence(auth, inMemoryPersistence);
const results = collection(db, 'student_results');
let anonymousPending;
export const isTeacher = () => auth.currentUser?.uid === teacherUid && !auth.currentUser.isAnonymous;
export function createTrainer({ trainer, grade, subject, topic }) {
  if (!/^[a-z0-9][a-z0-9-]{2,79}$/.test(trainer) || ![1,2,3,4].includes(grade) || !subject || !topic) throw new Error('Некорректные параметры задания');
  const scoped = query(results, where('trainer', '==', trainer));
  let unsubscribe = null;
  let generation = 0;
  const stop = () => { generation++; if (unsubscribe) unsubscribe(); unsubscribe = null; };
  async function saveResult(record) {
    await ready;
    const studentName = String(record.studentName ?? '').trim();
    const studentClass = String(record.studentClass ?? '').trim();
    if (!studentName || studentName.length > 40 || !studentClass || studentClass.length > 15) throw new Error('Введите тестовое имя и класс');
    if (auth.currentUser && !auth.currentUser.isAnonymous) throw new Error('Сначала выйдите из кабинета учителя');
    if (!auth.currentUser) {
      anonymousPending ??= signInAnonymously(auth).finally(() => { anonymousPending = null; });
      await anonymousPending;
    }
    const u = auth.currentUser;
    if (!u?.isAnonymous) throw new Error('Нет авторизации ученика');
    const now = new Date();
    const ref = await addDoc(results, { ...record, studentName, studentClass, trainer, grade, subject, topic, uid: u.uid, timestamp: now.getTime(), dateFormatted: now.toLocaleString('ru-RU'), createdAt: serverTimestamp(), schemaVersion: 1 });
    return ref.id;
  }
  async function loginTeacher(email, password) {
    await ready;
    if (anonymousPending) await anonymousPending;
    stop();
    const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (user.uid !== teacherUid) { await signOut(auth); throw new Error('Нет прав учителя'); }
  }
  function watchResults(onRows, onError) {
    if (!isTeacher()) throw new Error('Нет прав учителя');
    stop();
    const current = generation;
    unsubscribe = onSnapshot(scoped, snap => {
      if (current !== generation || !isTeacher()) return;
      onRows(snap.docs.map(d => ({ ...d.data(), id: d.id })).sort((a,b) => (b.timestamp || 0) - (a.timestamp || 0)));
    }, err => { if (current === generation) onError?.(err); });
    return () => { if (current === generation) stop(); };
  }
  async function logoutTeacher() { stop(); await ready; if (auth.currentUser) await signOut(auth); }
  async function deleteResults(studentClass = 'ALL') {
    if (!isTeacher()) throw new Error('Нет прав учителя');
    const snap = await getDocs(scoped);
    const selected = snap.docs.filter(d => studentClass === 'ALL' || d.data().studentClass === studentClass);
    let count = 0;
    for (const d of selected) { if (!isTeacher()) throw new Error('Сеанс завершён'); await deleteDoc(d.ref); count++; }
    return count;
  }
  return Object.freeze({ saveResult, loginTeacher, watchResults, logoutTeacher, deleteResults, isTeacher, stop });
}
