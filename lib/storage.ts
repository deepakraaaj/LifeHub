// Local storage utility for LifeHub data
export class LifeHubStorage {
  private static getStorageKey(userId: string, dataType: string): string {
    return `lifehub_${dataType}_${userId}`
  }

  // Generic methods for any data type
  static save<T>(userId: string, dataType: string, data: T[]): void {
    try {
      const key = this.getStorageKey(userId, dataType)
      localStorage.setItem(key, JSON.stringify(data))
    } catch (error) {
      console.error(`Error saving ${dataType}:`, error)
    }
  }

  static load<T>(userId: string, dataType: string): T[] {
    try {
      const key = this.getStorageKey(userId, dataType)
      const data = localStorage.getItem(key)
      return data ? JSON.parse(data) : []
    } catch (error) {
      console.error(`Error loading ${dataType}:`, error)
      return []
    }
  }

  static clear(userId: string, dataType: string): void {
    try {
      const key = this.getStorageKey(userId, dataType)
      localStorage.removeItem(key)
    } catch (error) {
      console.error(`Error clearing ${dataType}:`, error)
    }
  }

  // Specific methods for different data types
  static saveTasks(userId: string, tasks: any[]): void {
    this.save(userId, "tasks", tasks)
  }

  static loadTasks(userId: string): any[] {
    return this.load(userId, "tasks")
  }

  static saveJournal(userId: string, entries: any[]): void {
    this.save(userId, "journal", entries)
  }

  static loadJournal(userId: string): any[] {
    return this.load(userId, "journal")
  }

  static saveGratitude(userId: string, entries: any[]): void {
    this.save(userId, "gratitude", entries)
  }

  static loadGratitude(userId: string): any[] {
    return this.load(userId, "gratitude")
  }

  static saveTravel(userId: string, entries: any[]): void {
    this.save(userId, "travel", entries)
  }

  static loadTravel(userId: string): any[] {
    return this.load(userId, "travel")
  }

  static saveHabits(userId: string, habits: any[]): void {
    this.save(userId, "habits", habits)
  }

  static loadHabits(userId: string): any[] {
    return this.load(userId, "habits")
  }

  static saveResources(userId: string, resources: any[]): void {
    this.save(userId, "resources", resources)
  }

  static loadResources(userId: string): any[] {
    return this.load(userId, "resources")
  }

  static saveResourceGroups(userId: string, groups: any[]): void {
    this.save(userId, "resource_groups", groups)
  }

  static loadResourceGroups(userId: string): any[] {
    return this.load(userId, "resource_groups")
  }

  static saveNotes(userId: string, notes: any[]): void {
    this.save(userId, "notes", notes)
  }

  static loadNotes(userId: string): any[] {
    return this.load(userId, "notes")
  }

  static saveHealth(userId: string, entries: any[]): void {
    this.save(userId, "health", entries)
  }

  static loadHealth(userId: string): any[] {
    return this.load(userId, "health")
  }

  static saveFinance(userId: string, entries: any[]): void {
    this.save(userId, "finance", entries)
  }

  static loadFinance(userId: string): any[] {
    return this.load(userId, "finance")
  }

  static saveGoals(userId: string, goals: any[]): void {
    this.save(userId, "goals", goals)
  }

  static loadGoals(userId: string): any[] {
    return this.load(userId, "goals")
  }

  // Export all user data as JSON
  static exportUserData(userId: string): string {
    const userData = {
      tasks: this.loadTasks(userId),
      journal: this.loadJournal(userId),
      gratitude: this.loadGratitude(userId),
      travel: this.loadTravel(userId),
      habits: this.loadHabits(userId),
      resources: this.loadResources(userId),
      resource_groups: this.loadResourceGroups(userId),
      notes: this.loadNotes(userId),
      health: this.loadHealth(userId),
      finance: this.loadFinance(userId),
      goals: this.loadGoals(userId),
      exported_at: new Date().toISOString(),
    }
    return JSON.stringify(userData, null, 2)
  }

  // Import user data from JSON
  static importUserData(userId: string, jsonData: string): boolean {
    try {
      const userData = JSON.parse(jsonData)

      if (userData.tasks) this.saveTasks(userId, userData.tasks)
      if (userData.journal) this.saveJournal(userId, userData.journal)
      if (userData.gratitude) this.saveGratitude(userId, userData.gratitude)
      if (userData.travel) this.saveTravel(userId, userData.travel)
      if (userData.habits) this.saveHabits(userId, userData.habits)
      if (userData.resources) this.saveResources(userId, userData.resources)
      if (userData.resource_groups) this.saveResourceGroups(userId, userData.resource_groups)
      if (userData.notes) this.saveNotes(userId, userData.notes)
      if (userData.health) this.saveHealth(userId, userData.health)
      if (userData.finance) this.saveFinance(userId, userData.finance)
      if (userData.goals) this.saveGoals(userId, userData.goals)

      return true
    } catch (error) {
      console.error("Error importing user data:", error)
      return false
    }
  }

  // Clear all user data
  static clearAllUserData(userId: string): void {
    const dataTypes = [
      "tasks",
      "journal",
      "gratitude",
      "travel",
      "habits",
      "resources",
      "resource_groups",
      "notes",
      "health",
      "finance",
      "goals",
    ]

    dataTypes.forEach((dataType) => {
      this.clear(userId, dataType)
    })
  }
}
