import { create } from 'zustand';
import { Goal, CreateGoalInput, GoalStatus } from '../../../shared/types';
import { generateId } from '../../../shared/utils';
import { STORAGE_KEYS } from '../../../shared/constants';

interface GoalStore {
  goals: Goal[];
  activeGoalId?: string;
  
  // Actions
  addGoal: (input: CreateGoalInput) => void;
  updateGoal: (id: string, updates: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  startTimer: (goalId: string) => void;
  pauseTimer: (goalId: string) => void;
  resumeTimer: (goalId: string) => void;
  resetGoal: (goalId: string) => void;
  setActiveGoal: (goalId: string) => void;
  
  // Persistence
  loadGoals: () => void;
  saveGoals: () => void;
}

export const useGoalStore = create<GoalStore>((set, get) => ({
  goals: [],
  activeGoalId: undefined,

  addGoal: (input: CreateGoalInput) => {
    const newGoal: Goal = {
      id: generateId(),
      title: input.title,
      description: input.description,
      category: input.category,
      mode: input.mode,
      status: 'active',
      createdAt: Date.now(),
      startTime: Date.now(),
      elapsedTime: 0,
      totalDuration: input.endTime ? input.endTime - Date.now() : undefined,
      endTime: input.endTime,
      color: input.color,
    };

    set((state) => {
      const newGoals = [...state.goals, newGoal];
      // Auto-save to localStorage
      localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(newGoals));
      return { goals: newGoals, activeGoalId: newGoal.id };
    });
  },

  updateGoal: (id: string, updates: Partial<Goal>) => {
    set((state) => {
      const newGoals = state.goals.map((goal) =>
        goal.id === id ? { ...goal, ...updates } : goal
      );
      localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(newGoals));
      return { goals: newGoals };
    });
  },

  deleteGoal: (id: string) => {
    set((state) => {
      const newGoals = state.goals.filter((goal) => goal.id !== id);
      localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(newGoals));
      return {
        goals: newGoals,
        activeGoalId: state.activeGoalId === id ? undefined : state.activeGoalId,
      };
    });
  },

  startTimer: (goalId: string) => {
    get().updateGoal(goalId, {
      status: 'active',
      startTime: Date.now(),
      pausedAt: undefined,
    });
  },

  pauseTimer: (goalId: string) => {
    get().updateGoal(goalId, {
      status: 'paused',
      pausedAt: Date.now(),
    });
  },

  resumeTimer: (goalId: string) => {
    const goal = get().goals.find((g) => g.id === goalId);
    if (goal && goal.pausedAt) {
      const pausedDuration = Date.now() - goal.pausedAt;
      get().updateGoal(goalId, {
        status: 'active',
        startTime: (goal.startTime || 0) + pausedDuration,
        pausedAt: undefined,
      });
    }
  },

  resetGoal: (goalId: string) => {
    get().updateGoal(goalId, {
      status: 'active',
      startTime: Date.now(),
      elapsedTime: 0,
      pausedAt: undefined,
    });
  },

  setActiveGoal: (goalId: string) => {
    set({ activeGoalId: goalId });
  },

  loadGoals: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.GOALS);
      if (stored) {
        const goals = JSON.parse(stored);
        set({ goals });
      }
    } catch (error) {
      console.error('Failed to load goals:', error);
    }
  },

  saveGoals: () => {
    const { goals } = get();
    localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(goals));
  },
}));
