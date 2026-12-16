import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore'
import { firebaseDb } from '../config/firebase'
import type { CalculoSalvo } from '../types/calculadora'

const COLLECTION_CALCULOS = 'calculos'
const COLLECTION_CLIENTES = 'clientes'

function getDb(): Firestore {
  return firebaseDb
}

function calculoFromDoc(doc: DocumentData): CalculoSalvo {
  const data = doc.data()
  return {
    id: doc.id,
    idCliente: data.idCliente,
    idAplicacao: data.idAplicacao,
    inputs: data.inputs,
    resultado: data.resultado,
    cotacao: data.cotacao,
    criadoEm: data.criadoEm?.toDate?.()?.toISOString() ?? data.criadoEm ?? new Date().toISOString(),
  }
}

export const firestoreCalculadoraService = {
  async listarPorAplicacao(idCliente: string, idAplicacao: string): Promise<CalculoSalvo[]> {
    try {
      const db = getDb()
      const q = query(
        collection(db, COLLECTION_CLIENTES, idCliente, COLLECTION_CALCULOS),
        where('idAplicacao', '==', idAplicacao),
      )
      const snapshot = await getDocs(q)
      return snapshot.docs
        .map((doc) => calculoFromDoc(doc))
        .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    } catch (error) {
      console.error('Erro ao listar cálculos:', error)
      throw error
    }
  },

  async buscarPorId(idCliente: string, id: string): Promise<CalculoSalvo | null> {
    try {
      const db = getDb()
      const docRef = doc(db, COLLECTION_CLIENTES, idCliente, COLLECTION_CALCULOS, id)
      const docSnap = await getDoc(docRef)
      if (!docSnap.exists()) return null
      return calculoFromDoc(docSnap)
    } catch (error) {
      console.error('Erro ao buscar cálculo:', error)
      throw error
    }
  },

  async salvar(calculo: CalculoSalvo): Promise<CalculoSalvo> {
    try {
      const db = getDb()
      const docRef = doc(db, COLLECTION_CLIENTES, calculo.idCliente, COLLECTION_CALCULOS, calculo.id)
      const docSnap = await getDoc(docRef)

      const dataToSave = {
        idCliente: calculo.idCliente,
        idAplicacao: calculo.idAplicacao,
        inputs: calculo.inputs,
        resultado: calculo.resultado,
        cotacao: calculo.cotacao,
        criadoEm: serverTimestamp(),
      }

      if (docSnap.exists()) {
        await updateDoc(docRef, dataToSave)
      } else {
        await setDoc(docRef, dataToSave)
      }

      return calculo
    } catch (error) {
      console.error('Erro ao salvar cálculo:', error)
      throw error
    }
  },

  async remover(idCliente: string, id: string): Promise<void> {
    try {
      const db = getDb()
      const docRef = doc(db, COLLECTION_CLIENTES, idCliente, COLLECTION_CALCULOS, id)
      await deleteDoc(docRef)
    } catch (error) {
      console.error('Erro ao remover cálculo:', error)
      throw error
    }
  },
}

export type FirestoreCalculadoraService = typeof firestoreCalculadoraService