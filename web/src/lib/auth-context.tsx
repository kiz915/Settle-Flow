"use client";

import React, { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import type { User, Session } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase";
import { Organization, OrganizationMember } from "@/lib/types";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  organization: Organization | null;
  membership: OrganizationMember | null;
  loading: boolean;
  signUp: (email: string, password: string, orgName: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  updatePassword: (password: string) => Promise<{ error: Error | null }>;
  switchOrganization: (orgId: string) => Promise<void>;
  inviteMember: (email: string, role: string) => Promise<{ error: Error | null }>;
  resendVerificationEmail: (email: string) => Promise<{ error: Error | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [membership, setMembership] = useState<OrganizationMember | null>(null);
  const [loading, setLoading] = useState(true);

  const [supabase] = useState(() => createClient());

  const loadOrganization = useCallback(async (userId: string) => {
    try {
      const { data: memberships } = await supabase
        .from('organization_members')
        .select(`
          *,
          organization:organizations(*)
        `)
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (memberships && memberships.length > 0) {
        const lastOrgId = localStorage.getItem('settleflow_last_org_id');
        const activeMembership = lastOrgId
          ? memberships.find(m => m.organization_id === lastOrgId)
          : memberships[0];

        if (activeMembership) {
          setMembership(activeMembership);
          setOrganization(activeMembership.organization as Organization);
          localStorage.setItem('settleflow_last_org_id', activeMembership.organization_id);
        } else {
          setMembership(memberships[0]);
          setOrganization(memberships[0].organization as Organization);
          localStorage.setItem('settleflow_last_org_id', memberships[0].organization_id);
        }
      }
    } catch (error) {
      console.error('Failed to load organization:', error);
    }
  }, [supabase]);

  useEffect(() => {
    const initAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        await loadOrganization(session.user.id);
      }
      setLoading(false);
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        await loadOrganization(session.user.id);
      } else {
        setOrganization(null);
        setMembership(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [loadOrganization, supabase]);

  const signUp = async (email: string, password: string, orgName: string) => {
    const redirectUrl = `${window.location.origin}/auth/callback`;

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: orgName,
        }
      }
    });

    if (!error && supabase.auth.getSession) {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        await loadOrganization(session.user.id);
      }
    }

    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setOrganization(null);
    setMembership(null);
    localStorage.removeItem('settleflow_last_org_id');
  };

  const resetPassword = async (email: string) => {
    const redirectUrl = `${window.location.origin}/auth/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectUrl,
    });
    return { error };
  };

  const updatePassword = async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    return { error };
  };

  const switchOrganization = async (orgId: string) => {
    if (!user) return;

    const { data: memberships } = await supabase
      .from('organization_members')
      .select(`
        *,
        organization:organizations(*)
      `)
      .eq('user_id', user.id)
      .eq('organization_id', orgId)
      .eq('is_active', true)
      .single();

    if (memberships) {
      setMembership(memberships);
      setOrganization(memberships.organization as Organization);
      localStorage.setItem('settleflow_last_org_id', orgId);
    }
  };

  const inviteMember = async (email: string, role: string) => {
    if (!organization || !membership) return { error: new Error('No organization selected') };

    const { error } = await supabase
      .from('organization_invitations')
      .insert({
        organization_id: organization.id,
        email,
        role: role as OrganizationMember["role"],
        invited_by: user?.id,
      });

    return { error };
  };

  const resendVerificationEmail = async (email: string) => {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/verify-email`,
      },
    });
    return { error };
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      organization,
      membership,
      loading,
      signUp,
      signIn,
      signOut,
      resetPassword,
      updatePassword,
      switchOrganization,
      inviteMember,
      resendVerificationEmail,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}