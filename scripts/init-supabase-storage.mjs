import { createClient } from '@supabase/supabase-js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Manually parse .env from api-server
const envPath = path.resolve(__dirname, '../artifacts/api-server/.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const [key, ...valueParts] = line.split('=');
  if (key && valueParts.length > 0) {
    env[key.trim()] = valueParts.join('=').trim().replace(/^["']|["']$/g, '');
  }
});

const supabaseUrl = env.SUPABASE_URL;
const supabaseServiceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Supabase credentials missing in artifacts/api-server/.env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const buckets = ['images', 'products', 'categories', 'uploads'];

async function initStorage() {
  console.log('🚀 Initializing Supabase Storage buckets...');

  for (const bucketName of buckets) {
    try {
      const { data, error } = await supabase.storage.createBucket(bucketName, {
        public: true,
        allowedMimeTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp'],
        fileSizeLimit: 5242880 // 5MB
      });

      if (error) {
        // @ts-ignore
        if (error.message === 'Bucket already exists' || error.status === 409 || error.statusCode === '409') {
          console.log(`✅ Bucket "${bucketName}" already exists.`);
        } else {
          console.error(`❌ Error creating bucket "${bucketName}":`, error.message);
        }
      } else {
        console.log(`✨ Created bucket: "${bucketName}"`);
      }
    } catch (err) {
      console.error(`💥 Unexpected error for bucket "${bucketName}":`, err);
    }
  }

  console.log('🏁 Initialization complete.');
}

initStorage();
