
import { AppMode, Constraint, Violation, ConstraintType } from '../types';

export const AVAILABLE_CONSTRAINTS: Constraint[] = [
  // UI Constraints
  {
    id: 'no-inline-styles',
    label: 'No Inline Styles',
    description: 'Forbids use of style={{ ... }} in React components. Use Tailwind classes instead.',
    severity: 'hard',
    mode: 'ui',
    type: 'validation'
  },
  {
    id: 'no-arbitrary-tailwind',
    label: 'No Arbitrary Tailwind',
    description: 'Avoids arbitrary values (e.g., w-[35px]). Enforces design system consistency.',
    severity: 'soft',
    mode: 'ui',
    type: 'validation'
  },
  {
    id: 'require-alt-text',
    label: 'Accessibility: Alt Text',
    description: 'All <img> tags must have a meaningful alt attribute.',
    severity: 'hard',
    mode: 'ui',
    type: 'validation'
  },

  // UI Component Library Preferences (mutually exclusive)
  {
    id: 'lib-chakra-ui',
    label: 'Chakra UI',
    description: 'Use Chakra UI components (@chakra-ui/react)',
    severity: 'soft',
    mode: 'ui',
    type: 'preference',
    promptModifier: `
COMPONENT LIBRARY: Chakra UI
- Import from '@chakra-ui/react'
- Use: Box, Flex, Button, Input, Stack, Text, Heading, VStack, HStack
- Chakra props for styling: bg, color, p, m, fontSize, etc.
- Example: <Button colorScheme="blue" size="lg">Click</Button>`
  },
  {
    id: 'lib-material-ui',
    label: 'Material-UI',
    description: 'Use Material-UI components (@mui/material)',
    severity: 'soft',
    mode: 'ui',
    type: 'preference',
    promptModifier: `
COMPONENT LIBRARY: Material-UI (MUI)
- Import from '@mui/material'
- Use: Box, Button, TextField, Typography, Paper, Grid, Card
- Material Design principles
- Example: <Button variant="contained" color="primary">Click</Button>`
  },
  {
    id: 'lib-shadcn-ui',
    label: 'shadcn/ui',
    description: 'Use shadcn/ui components (Radix + Tailwind)',
    severity: 'soft',
    mode: 'ui',
    type: 'preference',
    promptModifier: `
COMPONENT LIBRARY: shadcn/ui
- Radix UI primitives with Tailwind styling
- Import from '@/components/ui'
- Use: Button, Card, Dialog, DropdownMenu, Input, Label
- Use cn() utility for class merging`
  },

  // CSS Framework Preferences (mutually exclusive)
  {
    id: 'css-bootstrap',
    label: 'Bootstrap',
    description: 'Use Bootstrap classes and components',
    severity: 'soft',
    mode: 'ui',
    type: 'preference',
    promptModifier: `
CSS FRAMEWORK: Bootstrap 5
- Use Bootstrap utility classes: d-flex, justify-content-center, mb-3
- Components: btn, btn-primary, card, navbar, container, row, col-*
- Grid system: container, row, col-md-6`
  },
  {
    id: 'css-styled-components',
    label: 'Styled Components',
    description: 'Use CSS-in-JS with styled-components',
    severity: 'soft',
    mode: 'ui',
    type: 'preference',
    promptModifier: `
CSS FRAMEWORK: styled-components
- Import styled from 'styled-components'
- Define: const Button = styled.button\`background: blue;\`
- Template literals for styles
- ThemeProvider for theming`
  },
  {
    id: 'css-modules',
    label: 'CSS Modules',
    description: 'Use CSS Modules for scoped styling',
    severity: 'soft',
    mode: 'ui',
    type: 'preference',
    promptModifier: `
CSS FRAMEWORK: CSS Modules
- Separate .module.css files
- Import: import styles from './App.module.css'
- Usage: className={styles.button}
- BEM naming convention`
  },
  
  // DevOps Constraints
  {
    id: 'no-latest-tag',
    label: 'No :latest Tags',
    description: 'Docker images must be pinned to specific versions, not :latest.',
    severity: 'hard',
    mode: 'devops',
    type: 'validation'
  },
  {
    id: 'require-healthchecks',
    label: 'Require Healthchecks',
    description: 'All services must have a defined healthcheck block.',
    severity: 'hard',
    mode: 'devops',
    type: 'validation'
  },
  {
    id: 'require-networks',
    label: 'Explicit Networks',
    description: 'Services must explicitly define networks, avoiding default bridge network.',
    severity: 'soft',
    mode: 'devops',
    type: 'validation'
  },

  // Backend API Constraints
  {
    id: 'backend-require-auth',
    label: 'Authentication Required',
    description: 'All endpoints must have JWT/OAuth authentication',
    severity: 'hard',
    mode: 'backend-api',
    type: 'validation'
  },
  {
    id: 'backend-require-validation',
    label: 'Input Validation',
    description: 'All POST/PUT endpoints must validate request body',
    severity: 'hard',
    mode: 'backend-api',
    type: 'validation'
  },

  // Database Schema Constraints
  {
    id: 'db-require-timestamps',
    label: 'Audit Timestamps',
    description: 'All tables must have created_at and updated_at',
    severity: 'hard',
    mode: 'database-schema',
    type: 'validation'
  },
  {
    id: 'db-require-indexes',
    label: 'Foreign Key Indexes',
    description: 'All foreign keys must have indexes',
    severity: 'hard',
    mode: 'database-schema',
    type: 'validation'
  }
];

export const validateConstraints = (code: string, activeConstraintIds: string[], mode: AppMode): Violation[] => {
  const violations: Violation[] = [];
  const activeConstraints = AVAILABLE_CONSTRAINTS.filter(
    c => activeConstraintIds.includes(c.id) && c.mode === mode && c.type === 'validation'
  );

  activeConstraints.forEach(constraint => {
    let isViolated = false;
    let evidence = '';

    // --- UI Validation Logic ---
    if (mode === 'ui') {
      if (constraint.id === 'no-inline-styles') {
        const match = code.match(/style\s*=\s*\{\{/);
        if (match) {
          isViolated = true;
          evidence = `Found inline style at: "${match[0]}..."`;
        }
      }
      if (constraint.id === 'no-arbitrary-tailwind') {
        // Look for -[123px] or -[#123456] pattern
        const match = code.match(/\w-\[[^\]]+\]/);
        if (match) {
          isViolated = true;
          evidence = `Found arbitrary value class: "${match[0]}"`;
        }
      }
      if (constraint.id === 'require-alt-text') {
        // Regex to find img tags without alt or with empty alt
        // Simple heuristic: match <img without "alt=" or with alt=""
        const imgTags = code.match(/<img[^>]+>/g) || [];
        for (const tag of imgTags) {
            if (!tag.includes('alt=') || tag.includes('alt=""') || tag.includes("alt=''")) {
                isViolated = true;
                evidence = `Found accessible violation in tag: ${tag}`;
                break;
            }
        }
      }
    }

    // --- DevOps Validation Logic ---
    if (mode === 'devops') {
        if (constraint.id === 'no-latest-tag') {
            const match = code.match(/image:.*:latest/);
            if (match) {
                isViolated = true;
                evidence = `Found volatile tag: "${match[0]}"`;
            }
            // Also check for images with NO tag (implicit latest), e.g. "image: nginx" vs "image: nginx:1.0"
            // This is trickier with regex, assuming standard "image: name:tag" format
            const imageLines = code.match(/image:\s*[\w\-/]+(\s|$)/gm);
            if (imageLines) {
                isViolated = true;
                evidence = `Found implicit latest tag: "${imageLines[0].trim()}"`;
            }
        }
        if (constraint.id === 'require-healthchecks') {
             // Heuristic: Check if 'healthcheck:' appears less times than 'image:' (rough approximation of services)
             // Better: check specific service blocks.
             // Simple regex check: does the file contain "healthcheck:"?
             // A proper parser would be better, but regex is requested for deterministic simplicity in browser.
             // Let's just check if it's missing entirely if selected.
             if (!code.includes('healthcheck:')) {
                 isViolated = true;
                 evidence = "No 'healthcheck' definitions found in the entire file.";
             }
        }
        if (constraint.id === 'require-networks') {
            if (!code.includes('networks:')) {
                isViolated = true;
                evidence = "No 'networks' configuration block found.";
            }
        }
    }

    // --- Backend API Validation Logic ---
    if (mode === 'backend-api') {
      if (constraint.id === 'backend-require-auth') {
        const hasAuth = /auth|jwt|token|passport|session/i.test(code);
        if (!hasAuth) {
          isViolated = true;
          evidence = "No authentication mechanism detected (JWT, OAuth, sessions, etc.)";
        }
      }
      if (constraint.id === 'backend-require-validation') {
        const hasValidation = /validate|validator|joi|yup|zod|express-validator/i.test(code);
        if (!hasValidation) {
          isViolated = true;
          evidence = "No input validation library or logic detected";
        }
      }
    }

    // --- Database Schema Validation Logic ---
    if (mode === 'database-schema') {
      if (constraint.id === 'db-require-timestamps') {
        const hasTimestamps = /created_at|updated_at|createdAt|updatedAt|timestamp/i.test(code);
        if (!hasTimestamps) {
          isViolated = true;
          evidence = "No timestamp columns (created_at, updated_at) detected";
        }
      }
      if (constraint.id === 'db-require-indexes') {
        const hasIndexes = /INDEX|index|@@index|@index/i.test(code);
        if (!hasIndexes) {
          isViolated = true;
          evidence = "No index definitions found";
        }
      }
    }

    if (isViolated) {
      violations.push({
        constraintId: constraint.id,
        label: constraint.label,
        description: constraint.description,
        severity: constraint.severity,
        evidence
      });
    }
  });

  return violations;
};
