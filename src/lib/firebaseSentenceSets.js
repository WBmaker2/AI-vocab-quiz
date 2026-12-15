import { collection, deleteDoc, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, where, writeBatch } from "firebase/firestore";
import { ensureFirebase } from "./firebaseCore.js";
import { createVocabularySetId } from "./firebaseSchools.js";
import {
  SENTENCE_BULK_MAX_UNITS,
  SENTENCE_MAX_ITEMS_PER_UNIT,
  normalizeStoredSentenceItems,
} from "../utils/sentenceOrder.js";
import { normalizeSentenceUnit } from "../utils/sentenceSetManager.js";

export const SENTENCE_SETS_COLLECTION = "sentenceSets";

export function createSentenceSetId(ownerUid, grade, unit) {
  return createVocabularySetId(ownerUid, grade, unit);
}

function getSentenceUpdatedAtMillis(value) {
  if (typeof value?.toMillis === "function") {
    return value.toMillis();
  }

  if (typeof value === "number") {
    return value;
  }

  const parsed = Date.parse(String(value ?? ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function pickPublishedSentenceSet(candidates) {
  const safeCandidates = Array.isArray(candidates) ? candidates : [];

  return (
    [...safeCandidates]
      .filter((candidate) => candidate?.data?.published === true)
      .sort((left, right) => {
        const timeDifference =
          getSentenceUpdatedAtMillis(right.data.updatedAt) -
          getSentenceUpdatedAtMillis(left.data.updatedAt);

        if (timeDifference !== 0) {
          return timeDifference;
        }

        const itemDifference =
          (Array.isArray(right.data.items) ? right.data.items.length : 0) -
          (Array.isArray(left.data.items) ? left.data.items.length : 0);

        if (itemDifference !== 0) {
          return itemDifference;
        }

        return String(left.id ?? "").localeCompare(String(right.id ?? ""));
      })[0] ?? null
  );
}

export async function listPublishedSentenceUnitsForCurriculum(grade) {
  const { db: firestore } = ensureFirebase();
  const cleanGrade = String(grade ?? "").trim();

  if (!cleanGrade) {
    return [];
  }

  const snapshot = await getDocs(
    query(
      collection(firestore, SENTENCE_SETS_COLLECTION),
      where("published", "==", true),
      where("grade", "==", cleanGrade),
    ),
  );
  const bestByUnit = new Map();

  snapshot.docs.forEach((item) => {
    const unit = normalizeSentenceUnit(item.data().unit);
    if (!unit) {
      return;
    }

    const existing = bestByUnit.get(unit);
    const candidate = { id: item.id, data: item.data() };
    const picked = existing
      ? pickPublishedSentenceSet([existing, candidate])
      : pickPublishedSentenceSet([candidate]);

    if (picked) {
      bestByUnit.set(unit, picked);
    }
  });

  return Array.from(bestByUnit.entries())
    .map(([unit, entry]) => ({
      unit,
      count: normalizeStoredSentenceItems(entry.data.items).length,
    }))
    .filter((entry) => entry.count > 0)
    .sort((left, right) =>
      left.unit.localeCompare(right.unit, undefined, {
        numeric: true,
        sensitivity: "base",
      }),
    );
}

export async function fetchPublishedSentenceSetForCurriculum({ grade, unit }) {
  const { db: firestore } = ensureFirebase();
  const cleanGrade = String(grade ?? "").trim();
  const cleanUnit = normalizeSentenceUnit(unit);

  if (!cleanGrade || !cleanUnit) {
    return null;
  }

  const snapshot = await getDocs(
    query(
      collection(firestore, SENTENCE_SETS_COLLECTION),
      where("published", "==", true),
      where("grade", "==", cleanGrade),
      where("unit", "==", cleanUnit),
      limit(10),
    ),
  );
  const selected = pickPublishedSentenceSet(
    snapshot.docs.map((item) => ({ id: item.id, data: item.data() })),
  );

  if (!selected) {
    return null;
  }

  const items = normalizeStoredSentenceItems(selected.data.items).map((item) => ({
    ...item,
    unit: cleanUnit,
  }));

  return items.length > 0
    ? { unit: cleanUnit, grade: cleanGrade, published: true, items }
    : null;
}

function sortByGradeAndUnit(left, right) {
  const gradeCompare = String(left.grade ?? "").localeCompare(
    String(right.grade ?? ""),
    undefined,
    { numeric: true, sensitivity: "base" },
  );

  if (gradeCompare !== 0) {
    return gradeCompare;
  }

  return String(left.unit ?? "").localeCompare(String(right.unit ?? ""), undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

export async function listTeacherSentenceCatalog(userId) {
  const { db: firestore } = ensureFirebase();
  const catalogQuery = query(
    collection(firestore, SENTENCE_SETS_COLLECTION),
    where("ownerUid", "==", userId),
  );
  const snapshot = await getDocs(catalogQuery);

  return snapshot.docs
    .map((item) => {
      const data = item.data();
      const items = normalizeStoredSentenceItems(data.items);

      return {
        id: item.id,
        ownerUid: data.ownerUid,
        grade: String(data.grade ?? "").trim(),
        unit: normalizeSentenceUnit(data.unit),
        published: Boolean(data.published),
        sourceType: String(data.sourceType ?? "manual"),
        items,
        count: items.length,
        updatedAt: data.updatedAt ?? null,
      };
    })
    .sort(sortByGradeAndUnit);
}

export async function fetchTeacherSentenceSet(userId, grade, unit) {
  const { db: firestore } = ensureFirebase();
  const cleanGrade = String(grade ?? "").trim();
  const cleanUnit = normalizeSentenceUnit(unit);

  if (!userId || !cleanGrade || !cleanUnit) {
    return { exists: false, grade: cleanGrade, unit: cleanUnit, published: false, items: [] };
  }

  const setRef = doc(
    firestore,
    SENTENCE_SETS_COLLECTION,
    createSentenceSetId(userId, cleanGrade, cleanUnit),
  );
  const snapshot = await getDoc(setRef);

  if (!snapshot.exists()) {
    return { exists: false, grade: cleanGrade, unit: cleanUnit, published: false, items: [] };
  }

  const data = snapshot.data();
  return {
    exists: true,
    grade: cleanGrade,
    unit: cleanUnit,
    published: Boolean(data.published),
    sourceType: String(data.sourceType ?? "manual"),
    items: normalizeStoredSentenceItems(data.items),
    updatedAt: data.updatedAt ?? null,
  };
}

export async function listPublishedSentenceUnitsForTeacher(userId, grade) {
  const { db: firestore } = ensureFirebase();
  const cleanGrade = String(grade ?? "").trim();

  if (!userId || !cleanGrade) {
    return [];
  }

  const setsQuery = query(
    collection(firestore, SENTENCE_SETS_COLLECTION),
    where("ownerUid", "==", userId),
    where("published", "==", true),
    where("grade", "==", cleanGrade),
  );
  const snapshot = await getDocs(setsQuery);

  return snapshot.docs
    .map((item) => {
      const data = item.data();
      const items = normalizeStoredSentenceItems(data.items);
      return {
        unit: normalizeSentenceUnit(data.unit),
        count: items.length,
      };
    })
    .filter((entry) => entry.unit && entry.count > 0)
    .sort((left, right) =>
      left.unit.localeCompare(right.unit, undefined, {
        numeric: true,
        sensitivity: "base",
      }),
    );
}

export async function fetchPublishedSentenceSet({ teacherUserId, grade, unit }) {
  const { db: firestore } = ensureFirebase();
  const cleanGrade = String(grade ?? "").trim();
  const cleanUnit = normalizeSentenceUnit(unit);

  if (!teacherUserId || !cleanGrade || !cleanUnit) {
    return null;
  }

  const setRef = doc(
    firestore,
    SENTENCE_SETS_COLLECTION,
    createSentenceSetId(teacherUserId, cleanGrade, cleanUnit),
  );
  const snapshot = await getDoc(setRef);

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  if (data.published !== true) {
    return null;
  }

  const items = normalizeStoredSentenceItems(data.items).map((item) => ({
    ...item,
    unit: cleanUnit,
  }));

  return items.length > 0
    ? { unit: cleanUnit, grade: cleanGrade, published: true, items }
    : null;
}

export async function deleteTeacherSentenceSet(userId, grade, unit) {
  const { db: firestore } = ensureFirebase();
  const cleanGrade = String(grade ?? "").trim();
  const cleanUnit = normalizeSentenceUnit(unit);

  if (!userId || !cleanGrade || !cleanUnit) {
    throw new Error("삭제할 문장 세트 정보가 없습니다.");
  }

  await deleteDoc(
    doc(
      firestore,
      SENTENCE_SETS_COLLECTION,
      createSentenceSetId(userId, cleanGrade, cleanUnit),
    ),
  );
}

export function prepareSentenceSetWrites({
  userId,
  teacherProfile,
  plans,
  updatedAt = serverTimestamp(),
}) {
  const cleanUserId = String(userId ?? "").trim();
  const teacherName = String(teacherProfile?.teacherName ?? "").trim();
  const schoolId = String(teacherProfile?.schoolId ?? "").trim();
  const schoolName = String(teacherProfile?.schoolName ?? "").trim();
  const safePlans = Array.isArray(plans) ? plans : [];

  if (!cleanUserId || !teacherName || !schoolId || !schoolName) {
    throw new Error("문장 세트를 저장할 선생님 정보가 완전하지 않습니다.");
  }

  if (safePlans.length === 0) {
    throw new Error("저장할 문장 세트가 없습니다.");
  }

  if (safePlans.length > SENTENCE_BULK_MAX_UNITS) {
    throw new Error(`문장 세트는 한 번에 ${SENTENCE_BULK_MAX_UNITS}개 단원까지 저장할 수 있습니다.`);
  }

  const seenUnits = new Set();

  return safePlans.map((plan) => {
    const grade = String(plan?.grade ?? "").trim();
    const unit = normalizeSentenceUnit(plan?.unit);
    const items = Array.isArray(plan?.items) ? plan.items : [];

    if (!grade || !unit) {
      throw new Error("문장 세트의 학년과 단원이 필요합니다.");
    }

    const unitKey = `${grade}__${unit}`;
    if (seenUnits.has(unitKey)) {
      throw new Error("같은 학년과 단원의 문장 세트가 중복되었습니다.");
    }
    seenUnits.add(unitKey);

    if (items.length === 0 || items.length > SENTENCE_MAX_ITEMS_PER_UNIT) {
      throw new Error(
        `한 단원의 문장은 1개 이상 ${SENTENCE_MAX_ITEMS_PER_UNIT}개 이하로 저장해야 합니다.`,
      );
    }

    return {
      id: createSentenceSetId(cleanUserId, grade, unit),
      data: {
        ownerUid: cleanUserId,
        schoolId,
        schoolName,
        teacherName,
        grade,
        unit,
        published: Boolean(plan.published),
        sourceType: plan.sourceType === "bulk" ? "bulk" : "manual",
        items: items.map((item, index) => ({
          id: String(item?.id ?? `sentence-${index + 1}`),
          order: index + 1,
          text: String(item?.text ?? "").trim(),
          tokens: Array.isArray(item?.tokens)
            ? item.tokens.map((token) => String(token ?? ""))
            : [],
          createdAt: String(item?.createdAt ?? ""),
        })),
        updatedAt,
      },
    };
  });
}

export async function saveTeacherSentenceSetsBatch({
  userId,
  teacherProfile,
  plans,
}) {
  const writes = prepareSentenceSetWrites({ userId, teacherProfile, plans });

  if (writes.length === 1) {
    const { db: firestore } = ensureFirebase();
    const write = writes[0];
    await setDoc(doc(firestore, SENTENCE_SETS_COLLECTION, write.id), write.data, {
      merge: true,
    });
    return [write.id];
  }

  const { db: firestore } = ensureFirebase();
  const batch = writeBatch(firestore);

  writes.forEach((write) => {
    batch.set(doc(firestore, SENTENCE_SETS_COLLECTION, write.id), write.data, {
      merge: true,
    });
  });
  await batch.commit();

  return writes.map((write) => write.id);
}
