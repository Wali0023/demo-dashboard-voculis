---
name: Voculis Partner API Design System
colors:
  surface: '#f5faf8'
  surface-dim: '#d6dbd9'
  surface-bright: '#f5faf8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f0f5f2'
  surface-container: '#eaefed'
  surface-container-high: '#e4e9e7'
  surface-container-highest: '#dee4e1'
  on-surface: '#171d1c'
  on-surface-variant: '#3d4947'
  inverse-surface: '#2c3130'
  inverse-on-surface: '#edf2f0'
  outline: '#6d7a77'
  outline-variant: '#bcc9c6'
  surface-tint: '#006a61'
  primary: '#00685f'
  on-primary: '#ffffff'
  primary-container: '#008378'
  on-primary-container: '#f4fffc'
  inverse-primary: '#6bd8cb'
  secondary: '#575e70'
  on-secondary: '#ffffff'
  secondary-container: '#d9dff5'
  on-secondary-container: '#5c6274'
  tertiary: '#924628'
  on-tertiary: '#ffffff'
  tertiary-container: '#b05e3d'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#89f5e7'
  primary-fixed-dim: '#6bd8cb'
  on-primary-fixed: '#00201d'
  on-primary-fixed-variant: '#005049'
  secondary-fixed: '#dce2f7'
  secondary-fixed-dim: '#c0c6db'
  on-secondary-fixed: '#141b2b'
  on-secondary-fixed-variant: '#404758'
  tertiary-fixed: '#ffdbce'
  tertiary-fixed-dim: '#ffb59a'
  on-tertiary-fixed: '#370e00'
  on-tertiary-fixed-variant: '#773215'
  background: '#f5faf8'
  on-background: '#171d1c'
  surface-variant: '#dee4e1'
typography:
  display-xl:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.03em
  code:
    fontFamily: Monaco, monospace
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 0.25rem
  sm: 0.5rem
  md: 1rem
  lg: 1.5rem
  xl: 2rem
  gutter: 1.5rem
  margin: 2rem
---

## Brand & Style

The design system is engineered for high-utility B2B operations. It facilitates the management of complex API infrastructures through a lens of technical precision and reliable performance. The brand personality is stoic, expert, and efficient, avoiding decorative elements in favor of functional clarity.

The aesthetic follows a **Corporate / Modern** approach with a "tool-first" philosophy. It prioritizes information density and logical grouping over large-scale marketing visuals. The emotional response should be one of control and clarity, ensuring partners can monitor and configure their API integrations without visual fatigue.

## Colors

The palette is restrained to maintain focus on data and status. The background uses a soft gray (#F9FAFB) to create a subtle contrast with the primary workspace surfaces, which are pure white (#FFFFFF).

The primary accent is a professional Teal (#0D9488), used exclusively for primary calls to action, active navigation states, and critical progress indicators. Dark slate (#111827) provides high-contrast legibility for primary text, while a neutral gray scale is utilized for secondary information and borders. Status colors (success, warning, error) are slightly desaturated to maintain the professional tone while remaining distinct.

## Typography

This design system utilizes **Inter** for all UI elements to ensure maximum legibility across dense data displays. The typographic scale is tightly controlled to create a clear hierarchy between administrative headers and operational data.

Headlines use semi-bold weights with slight negative letter-spacing to appear compact and authoritative. Body text defaults to 14px for a balance of density and readability. For developer-centric content, such as API endpoints or payloads, a monospace stack is introduced. Labels use uppercase or bold weights at smaller sizes to clearly identify data fields without consuming excessive vertical space.

## Layout & Spacing

The layout philosophy is based on a **12-column fluid grid** with fixed-width sidebars (240px or 280px). Content is organized into modular "panels" that adapt to the viewport width while maintaining consistent internal padding.

A 4px baseline grid governs all spacing units. Operational density is achieved by using "md" (16px) for major section spacing and "sm" (8px) for related element grouping. Split panels are used extensively for API documentation and configuration screens, allowing partners to view technical specifications alongside their active work environment.

## Elevation & Depth

Visual hierarchy in the design system is established through **low-contrast outlines** and **tonal layers** rather than heavy shadows. 

1.  **Level 0 (Background):** #F9FAFB. The base canvas.
2.  **Level 1 (Surfaces):** #FFFFFF. White cards and panels with a 1px border (#E5E7EB).
3.  **Level 2 (Overlays):** Modals and dropdowns use a very soft, diffused shadow (0px 4px 12px rgba(0,0,0,0.05)) to separate them from the surface level.

Depth is used to signify interactivity or containment. For example, a "split panel" view might use a subtle gray background on the left side to distinguish navigation/filtering from the primary content area on the right.

## Shapes

The design system adopts a **Soft (Level 1)** roundedness profile. Standard components like buttons and inputs use a 4px (0.25rem) radius, while larger containers like cards use an 8px (0.5rem) radius. 

This approach provides a modern, professional feel without the "playful" nature of pill-shaped or highly rounded elements. It maintains a structured, geometric appearance that aligns with the grid-based layout.

## Components

### Buttons
Primary buttons use a solid Teal (#0D9488) fill with white text. Secondary buttons use a white background with a subtle gray border (#E5E7EB) and slate text. Tertiary buttons are text-only with a slight hover background.

### Tables
Tables are the core of the operational dashboard. They feature 48px row heights for density, horizontal dividers only, and a subtle background change on hover. Header cells use "label-sm" typography with a light gray background tint (#F9FAFB).

### Forms & Inputs
Inputs use a 1px border (#E5E7EB) that shifts to Teal (#0D9488) on focus. Labels are positioned above the field using "body-sm" semi-bold. Error states are indicated by a red border and a small supporting text string below the input.

### Status Badges
Badges use a "subtle-fill" style: a very light version of the status color for the background with a high-contrast dark version for the text (e.g., light green background with dark emerald text).

### Step Indicators & Progress
Horizontal step indicators use thin lines and small numbered circles. Active steps are highlighted in Teal, while completed steps use a simple check icon to minimize visual noise.

### Split Panels
Used for "Master-Detail" views. The left panel contains the list or navigation, and the right panel displays the expanded details or API configuration settings, separated by a vertical border.