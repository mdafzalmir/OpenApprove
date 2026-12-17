import type { GlobalConfig } from 'payload'

import { DEFAULT_AGENCY_NAME, DEFAULT_CLIENT_INSTRUCTIONS } from '@/lib/constants/app'
import { staffOnly } from '@/payload/access'

/**
 * White-label settings (steering 01). Read is public because the login page and the
 * PWA manifest show the agency name; keep only public contact details here.
 */
export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Agency settings',
  admin: { group: 'System' },
  access: {
    read: () => true,
    update: staffOnly,
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'agencyName',
          type: 'text',
          required: true,
          defaultValue: DEFAULT_AGENCY_NAME,
          maxLength: 60,
        },
        { name: 'tagline', type: 'text', maxLength: 120, defaultValue: 'Client approval portal' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'contactPhone', type: 'text', maxLength: 40 },
        {
          name: 'contactWhatsApp',
          label: 'WhatsApp number',
          type: 'text',
          maxLength: 40,
          admin: { description: 'With country code, digits only, e.g. 919876543210' },
        },
        { name: 'contactEmail', type: 'email' },
      ],
    },
    {
      name: 'defaultInstructions',
      label: 'Default instructions for approvals',
      type: 'textarea',
      required: true,
      maxLength: 1000,
      defaultValue: DEFAULT_CLIENT_INSTRUCTIONS,
    },
    {
      // Set once staff remove the demo data; the seeder then never adds it again.
      name: 'demoDataRemoved',
      type: 'checkbox',
      defaultValue: false,
      admin: { hidden: true },
    },
  ],
}
