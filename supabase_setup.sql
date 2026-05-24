-- ============================================================================
-- DBL CONTROL CENTER - SUPABASE PRODUCTION SETUP & SETUP SCRIPT
-- ============================================================================
-- Run this script directly in the Supabase "SQL Editor" panel to configure your database:
-- https://supabase.com/dashboard/project/sddsibejpgzziuosgieq/sql/new
-- ============================================================================

-- Ensure the pgcrypto extension is enabled for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ============================================================================
-- 1. SECURE ADMIN ACCOUNT CREATION
-- ============================================================================
-- This inserts the primary administrator account (admin@dblinfo.com) 
-- using the encrypted password "Sathwik@3159".

DO $$
DECLARE
  _user_id UUID := gen_random_uuid();
BEGIN
  -- Insert into auth.users if not already exists
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@dblinfo.com') THEN
    
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      recovery_sent_at,
      last_sign_in_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_sent_at,
      is_super_admin,
      confirmed_at
    )
    VALUES (
      '00000000-0000-0000-0000-000000000000',
      _user_id,
      'authenticated',
      'authenticated',
      'admin@dblinfo.com',
      crypt('Sathwik@3159', gen_salt('bf')),
      now(),
      now(),
      now(),
      '{"provider":"email","providers":["email"]}',
      '{"role":"admin"}',
      now(),
      now(),
      '',
      '',
      now(),
      false,
      now()
    );

    -- Insert into auth.identities to link login credential provider
    INSERT INTO auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    )
    VALUES (
      gen_random_uuid(),
      _user_id,
      format('{"sub":"%s","email":"%s"}', _user_id, 'admin@dblinfo.com')::jsonb,
      'email',
      now(),
      now(),
      now()
    );

    RAISE NOTICE 'Administrator account created successfully with ID: %', _user_id;
  ELSE
    RAISE NOTICE 'Administrator account already exists. Update password or proceed.';
  END IF;
END $$;


-- ============================================================================
-- 2. PUBLIC SCHEMAS AND TABLES
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Leads (CRM Contacts) Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  phone TEXT,
  budget TEXT,
  services_interested TEXT,
  message TEXT,
  status TEXT DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Closed')),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- ----------------------------------------------------------------------------
-- Newsletters Subscribers Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.newsletters (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- ----------------------------------------------------------------------------
-- Invoices Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_number TEXT NOT NULL UNIQUE,
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  client_company TEXT,
  issue_date DATE DEFAULT CURRENT_DATE NOT NULL,
  due_date DATE NOT NULL,
  status TEXT DEFAULT 'Draft' CHECK (status IN ('Draft', 'Sent', 'Paid', 'Overdue')),
  tax_rate NUMERIC DEFAULT 0 NOT NULL,
  discount NUMERIC DEFAULT 0 NOT NULL,
  subtotal NUMERIC DEFAULT 0 NOT NULL,
  total NUMERIC DEFAULT 0 NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- ----------------------------------------------------------------------------
-- Invoice Line Items Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invoice_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE CASCADE NOT NULL,
  description TEXT NOT NULL,
  quantity INTEGER DEFAULT 1 NOT NULL,
  unit_price NUMERIC NOT NULL,
  amount NUMERIC NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- ----------------------------------------------------------------------------
-- Quotes & Estimates Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quotes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  quote_number TEXT NOT NULL UNIQUE,
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  client_company TEXT,
  issue_date DATE DEFAULT CURRENT_DATE NOT NULL,
  valid_until DATE NOT NULL,
  status TEXT DEFAULT 'Draft' CHECK (status IN ('Draft', 'Sent', 'Approved', 'Signed', 'Invoiced')),
  tax_rate NUMERIC DEFAULT 0 NOT NULL,
  discount NUMERIC DEFAULT 0 NOT NULL,
  subtotal NUMERIC DEFAULT 0 NOT NULL,
  total NUMERIC DEFAULT 0 NOT NULL,
  notes TEXT,
  signature_name TEXT,
  signed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- ----------------------------------------------------------------------------
-- Quote Line Items Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quote_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  quote_id UUID REFERENCES public.quotes(id) ON DELETE CASCADE NOT NULL,
  description TEXT NOT NULL,
  quantity INTEGER DEFAULT 1 NOT NULL,
  unit_price NUMERIC NOT NULL,
  amount NUMERIC NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);


-- ============================================================================
-- 3. ENABLE ROW LEVEL SECURITY (RLS) FOR FULL DATA DEFENSE
-- ============================================================================
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quote_items ENABLE ROW LEVEL SECURITY;


-- ============================================================================
-- 4. CREATE RLS POLICIES FOR AUTHENTICATED ADMINISTRATORS
-- ============================================================================
-- Grant full read, update, delete permissions to users who log in successfully

-- Leads Policies
CREATE POLICY "Allow authenticated admins full access to leads" 
  ON public.leads FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Newsletters Policies
CREATE POLICY "Allow authenticated admins full access to newsletters" 
  ON public.newsletters FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Invoices Policies
CREATE POLICY "Allow authenticated admins full access to invoices" 
  ON public.invoices FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Invoice Items Policies
CREATE POLICY "Allow authenticated admins full access to invoice_items" 
  ON public.invoice_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Quotes Policies
CREATE POLICY "Allow authenticated admins full access to quotes" 
  ON public.quotes FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Quote Items Policies
CREATE POLICY "Allow authenticated admins full access to quote_items" 
  ON public.quote_items FOR ALL TO authenticated USING (true) WITH CHECK (true);


-- ============================================================================
-- 5. PERFORMANCE AND SEARCH OPTIMIZATION INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_invoices_number ON public.invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_invoices_client ON public.invoices(client_name);
CREATE INDEX IF NOT EXISTS idx_quotes_number ON public.quotes(quote_number);
CREATE INDEX IF NOT EXISTS idx_quotes_client ON public.quotes(client_name);
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON public.invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_quote_items_quote ON public.quote_items(quote_id);

RAISE NOTICE 'Database setup complete. Leads, Newsletters, Invoices, and Quotes are fully operational.';
