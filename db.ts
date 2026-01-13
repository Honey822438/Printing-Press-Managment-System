
import { Employee, AttendanceRecord, SystemConfig, User, AdvanceRecord, CashbookEntry, ClientOrder } from './types';
import { DEFAULT_CONFIG } from './constants';

const DB_NAME = 'PrintBoss_Enterprise_Storage_v5'; 
const DB_VERSION = 2; // Incremented version

export class Database {
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('employees')) db.createObjectStore('employees', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('records')) db.createObjectStore('records', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('advances')) db.createObjectStore('advances', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('config')) db.createObjectStore('config', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('users')) db.createObjectStore('users', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('cashbook')) db.createObjectStore('cashbook', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('clients')) db.createObjectStore('clients', { keyPath: 'id' });
      };

      request.onsuccess = (event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        resolve();
      };

      request.onerror = (e) => reject(new Error('Failed to open persistent storage'));
    });
  }

  async getUsers(): Promise<User[]> { return this.getAll<User>('users'); }
  async saveUser(user: User): Promise<void> { return this.put('users', user); }
  async findUser(username: string): Promise<User | undefined> {
    const users = await this.getUsers();
    return users.find(u => u.username === username);
  }

  async getEmployees(): Promise<Employee[]> { return this.getAll<Employee>('employees'); }
  async saveEmployee(employee: Employee): Promise<void> { return this.put('employees', employee); }
  async deleteEmployee(id: string): Promise<void> { return this.delete('employees', id); }

  async getRecords(): Promise<AttendanceRecord[]> { return this.getAll<AttendanceRecord>('records'); }
  async addRecord(record: AttendanceRecord): Promise<void> { return this.put('records', record); }

  async getAdvances(): Promise<AdvanceRecord[]> { return this.getAll<AdvanceRecord>('advances'); }
  async addAdvance(advance: AdvanceRecord): Promise<void> { return this.put('advances', advance); }

  async getCashbook(): Promise<CashbookEntry[]> { return this.getAll<CashbookEntry>('cashbook'); }
  async addCashbookEntry(entry: CashbookEntry): Promise<void> { return this.put('cashbook', entry); }
  async deleteCashbookEntry(id: string): Promise<void> { return this.delete('cashbook', id); }

  async getClientOrders(): Promise<ClientOrder[]> { return this.getAll<ClientOrder>('clients'); }
  async saveClientOrder(order: ClientOrder): Promise<void> { return this.put('clients', order); }
  async deleteClientOrder(id: string): Promise<void> { return this.delete('clients', id); }

  async getConfig(): Promise<SystemConfig> {
    const configData = await this.get<{ key: string; value: SystemConfig }>('config', 'main');
    return configData?.value || DEFAULT_CONFIG;
  }

  private async getAll<T>(storeName: string): Promise<T[]> {
    return new Promise((resolve, reject) => {
      if (!this.db) return resolve([]);
      const transaction = this.db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error(`Error getting data from ${storeName}`));
    });
  }

  private async get<T>(storeName: string, key: string): Promise<T | undefined> {
    return new Promise((resolve, reject) => {
      if (!this.db) return resolve(undefined);
      const transaction = this.db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error(`Error getting key ${key} from ${storeName}`));
    });
  }

  private async put(storeName: string, data: any): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error('DB not initialized'));
      const transaction = this.db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put(data);
      request.onsuccess = () => resolve();
      request.onerror = (e) => reject(new Error(`Error putting data into ${storeName}`));
    });
  }

  private async delete(storeName: string, key: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject(new Error('DB not initialized'));
      const transaction = this.db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error(`Error deleting key ${key} from ${storeName}`));
    });
  }
}

export const db = new Database();
