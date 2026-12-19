import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../api.ts';
import type { NavSection } from '../types.ts';
import {
  getBaselineRolePermissions,
  type FieldAccessLevel,
  type RolePermissionsPayload,
  type ScreenPermissionState,
} from '../../shared/permissionsRegistry.ts';

interface PermissionsContextValue {
  permissions: RolePermissionsPayload | null;
  refreshPermissions: () => Promise<void>;
  canView: (screen: NavSection) => boolean;
  canAction: (screen: NavSection, action: keyof ScreenPermissionState) => boolean;
  fieldAccess: (screen: NavSection, fieldKey: string) => FieldAccessLevel;
}

const PermissionsContext = createContext<PermissionsContextValue>({
  permissions: null,
  refreshPermissions: async () => {},
  canView: () => true,
  canAction: () => true,
  fieldAccess: () => 'editable',
});

export function PermissionsProvider({ userId, roleId, children }: { userId: string | null; roleId: string; children: React.ReactNode }) {
  const [permissions, setPermissions] = useState<RolePermissionsPayload>(() => getBaselineRolePermissions(roleId));

  const refreshPermissions = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await apiFetch<RolePermissionsPayload>('/api/auth/my-permissions');
      setPermissions(data);
    } catch {
      setPermissions(getBaselineRolePermissions(roleId));
    }
  }, [userId, roleId]);

  useEffect(() => {
    setPermissions(getBaselineRolePermissions(roleId));
    refreshPermissions();
  }, [roleId, refreshPermissions]);

  const canView = useCallback((screen: NavSection) => {
    const sc = permissions.screens[screen];
    return sc ? sc.canView : true;
  }, [permissions]);

  const canAction = useCallback((screen: NavSection, action: keyof ScreenPermissionState) => {
    const sc = permissions.screens[screen];
    return sc ? Boolean(sc[action]) : true;
  }, [permissions]);

  const fieldAccess = useCallback((screen: NavSection, fieldKey: string): FieldAccessLevel => {
    return permissions.fields[screen]?.[fieldKey] || 'editable';
  }, [permissions]);

  return (
    <PermissionsContext.Provider value={{ permissions, refreshPermissions, canView, canAction, fieldAccess }}>
      {children}
    </PermissionsContext.Provider>
  );
}

export function usePermissions() {
  return useContext(PermissionsContext);
}
