import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  getStoredAuthType,
  getStoredToken,
  setStoredAuth,
} from '../services/api.js';
import { disconnectSocket } from '../services/socket.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [actor, setActor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ageConfirmed, setAgeConfirmed] = useState(
    () => localStorage.getItem('unheard_age_confirmed') === 'true'
  );

  const confirmAge = useCallback(() => {
    localStorage.setItem('unheard_age_confirmed', 'true');
    setAgeConfirmed(true);
  }, []);

  const hydrate = useCallback(async () => {
    const token = getStoredToken();
    const authType = getStoredAuthType();

    if (!token) {
      setActor(null);
      setLoading(false);
      return;
    }

    try {
      if (authType === 'user') {
        const { user } = await apiRequest('/auth/me');
        setActor({
          type: 'user',
          actorId: `user:${user.id}`,
          displayName: user.preferences?.anonymousName || user.username,
          role: user.role,
          preferredRole: user.preferences?.preferredRole || 'guest',
          selectedTopics: user.preferences?.selectedTopics || [],
          preferences: user.preferences || {},
          user,
        });
      } else {
        const { session } = await apiRequest('/sessions/me');
        setActor({
          type: 'anon',
          actorId: session.actorId,
          displayName: session.anonymousName,
          role: 'guest_account',
          preferredRole: session.role || 'guest',
          selectedTopics: session.selectedTopics || [],
          preferences: session.preferences || {},
          session,
        });
      }
    } catch {
      setStoredAuth(null, null);
      setActor(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const ensureAnonymousSession = useCallback(
    async (overrides = {}) => {
      if (actor) return actor;
      const { token, session } = await apiRequest('/sessions', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify(overrides),
      });
      setStoredAuth(token, 'anon');
      const nextActor = {
        type: 'anon',
        actorId: session.actorId,
        displayName: session.anonymousName,
        role: 'guest_account',
        preferredRole: session.role || 'guest',
        selectedTopics: session.selectedTopics || [],
        preferences: session.preferences || {},
        session,
      };
      setActor(nextActor);
      return nextActor;
    },
    [actor]
  );

  const login = useCallback(async (email, password) => {
    disconnectSocket();
    const { token, user } = await apiRequest('/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    });
    setStoredAuth(token, 'user');
    const nextActor = {
      type: 'user',
      actorId: `user:${user.id}`,
      displayName: user.preferences?.anonymousName || user.username,
      role: user.role,
      preferredRole: user.preferences?.preferredRole || 'guest',
      selectedTopics: user.preferences?.selectedTopics || [],
      preferences: user.preferences || {},
      user,
    };
    setActor(nextActor);
    return nextActor;
  }, []);

  const register = useCallback(async ({ username, email, password, anonymousName }) => {
    disconnectSocket();
    const { token, user } = await apiRequest('/auth/register', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ username, email, password, anonymousName }),
    });
    setStoredAuth(token, 'user');
    const nextActor = {
      type: 'user',
      actorId: `user:${user.id}`,
      displayName: user.preferences?.anonymousName || user.username,
      role: user.role,
      preferredRole: user.preferences?.preferredRole || 'guest',
      selectedTopics: user.preferences?.selectedTopics || [],
      preferences: user.preferences || {},
      user,
    };
    setActor(nextActor);
    return nextActor;
  }, []);

  const logout = useCallback(async () => {
    disconnectSocket();
    if (actor?.type === 'anon') {
      await apiRequest('/sessions/me', { method: 'DELETE' }).catch(() => {});
    } else if (actor?.type === 'user') {
      await apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
    }
    setStoredAuth(null, null);
    setActor(null);
  }, [actor]);

  const updatePreferences = useCallback(
    async (updates) => {
      if (!actor) return null;
      if (actor.type === 'user') {
        const { user } = await apiRequest('/users/me', {
          method: 'PATCH',
          body: JSON.stringify({ preferences: updates }),
        });
        const nextActor = {
          ...actor,
          displayName: user.preferences?.anonymousName || user.username,
          preferredRole: user.preferences?.preferredRole || 'guest',
          selectedTopics: user.preferences?.selectedTopics || [],
          preferences: user.preferences || {},
          user,
        };
        setActor(nextActor);
        return nextActor;
      }

      const payload = {};
      if (updates.anonymousName) payload.anonymousName = updates.anonymousName;
      if (updates.preferredRole) payload.role = updates.preferredRole;
      if (updates.selectedTopics) payload.selectedTopics = updates.selectedTopics;
      const prefKeys = ['voiceModEnabled', 'voiceModIntensity', 'voiceModPreset', 'preferredMicId', 'relayOnly'];
      const prefPatch = {};
      for (const k of prefKeys) {
        if (updates[k] !== undefined) prefPatch[k] = updates[k];
      }
      if (Object.keys(prefPatch).length > 0) payload.preferences = prefPatch;

      const { session } = await apiRequest('/sessions/me', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      const nextActor = {
        ...actor,
        displayName: session.anonymousName,
        preferredRole: session.role || 'guest',
        selectedTopics: session.selectedTopics || [],
        preferences: session.preferences || {},
        session,
      };
      setActor(nextActor);
      return nextActor;
    },
    [actor]
  );

  return (
    <AuthContext.Provider
      value={{
        actor,
        loading,
        ageConfirmed,
        confirmAge,
        ensureAnonymousSession,
        login,
        register,
        logout,
        updatePreferences,
        refreshActor: hydrate,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
