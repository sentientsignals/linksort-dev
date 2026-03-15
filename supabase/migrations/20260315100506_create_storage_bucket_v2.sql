/*
  # Create Storage Bucket for Images

  ## Overview
  This migration creates a public storage bucket for storing generated images from DALL-E.

  ## New Storage Buckets
  
  ### `images`
  - Public bucket for card images
  - Allows authenticated users to upload
  - Anyone can read (public access)

  ## Security
  - RLS policies ensure only authenticated users can upload
  - Public read access for generated images
*/

-- Create storage bucket for images
INSERT INTO storage.buckets (id, name, public)
VALUES ('images', 'images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload images
CREATE POLICY "Authenticated users can upload images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'images');

-- Allow public read access to images
CREATE POLICY "Public read access to images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'images');

-- Allow authenticated users to delete images
CREATE POLICY "Authenticated users can delete images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'images');
