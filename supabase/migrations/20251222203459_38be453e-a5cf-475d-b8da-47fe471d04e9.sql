-- Fix CVs storage bucket security: make it private and restrict access to authenticated users only

-- First, update the bucket to be private
UPDATE storage.buckets SET public = false WHERE id = 'cvs';

-- Drop existing overly permissive policies
DROP POLICY IF EXISTS "Public read access for CVs" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload CVs" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete their CVs" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view CVs" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload CVs" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete CVs" ON storage.objects;

-- Create proper authenticated-only policies for the CVs bucket
CREATE POLICY "Authenticated users can view CVs"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'cvs');

CREATE POLICY "Authenticated users can upload CVs"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'cvs');

CREATE POLICY "Authenticated users can update CVs"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'cvs');

CREATE POLICY "Authenticated users can delete CVs"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'cvs');