# MEKADIGI-FLOW Architecture Documentation

## Overview
MEKADIGI-FLOW is a profit visualization DX tool built with 18 years of field experience embedded. This document outlines the improved architecture that decouples calculation logic from submission logic while maintaining the original neon design and ergonomics.

## Architecture Principles

### 1. Decoupled Design
- **UI Layer**: Pure React components with no business logic
- **Calculation Layer**: Pure functions with no side effects
- **Submission Layer**: External API integration without calculation interference

### 2. Field Experience First
- 18 years of maintenance experience embedded
- Safety-first error handling
- Real-time calculation with slider synchronization
- Smartphone-optimized UI with large touch targets

### 3. MEKADIGI-FLOW Brand Consistency
- Neon color scheme preserved
- Dot font (Press Start 2P) maintained
- Yellow theme with deep navy background
- Mechanical slider design

## Directory Structure

```
src/
|-- hooks/
|   |-- useProfitCalc.ts      # Pure calculation logic
|   |-- useReportSubmit.ts    # External submission logic
|   `-- index.ts              # Hook exports
|
|-- components/
|   |-- ui/
|   |   |-- DiagnosisCard.tsx     # Reusable diagnosis cards
|   |   |-- SliderInput.tsx       # Reusable slider inputs
|   |   |-- ValueDisplay.tsx      # Value display components
|   |   |-- SubmissionButton.tsx  # Save button with loading
|   |   |-- NotificationMessage.tsx # Success/error messages
|   |   `-- index.ts              # Component exports
|   `-- layout/
|       `-- (future layout components)
|
|-- lib/
|   |-- kagoshimaCalculator.ts  # Monthly data calculation
|   `-- (future utility libraries)
|
`-- types/
    |-- index.ts               # Type definitions
    `-- (future type definitions)
```

## Core Hooks

### useProfitCalc
**Purpose**: Pure calculation logic with no side effects

**Features**:
- Real-time profit calculation
- Store/Customer value computation
- Input validation
- Performance optimization with useMemo

**Usage**:
```typescript
const { profitResult, isValidData } = useProfitCalc(workData, rates);
```

### useReportSubmit
**Purpose**: External submission without calculation interference

**Features**:
- Local storage persistence
- GAS/AppSheet integration ready
- Loading state management
- Error handling and notifications
- Duplicate submission prevention

**Usage**:
```typescript
const { submitReport, isSubmitting, submissionResult } = useReportSubmit({
  enableLocalStorage: true,
  enableGAS: false, // Set to true when ready
  enableAppSheet: false // Set to true when ready
});
```

## UI Components

### DiagnosisCard
Reusable component for LINE/Phone/Visit diagnosis cards
- Maintains original neon design
- Synchronized icon and text sizes
- Disabled state support

### SliderInput
Reusable slider for paperwork time and distance
- Yellow mechanical design
- Large thumb for smartphone operation
- Real-time value display

### ValueDisplay
Reusable component for displaying calculated values
- Currency/number/time formatting
- Multiple size options
- Icon support

### SubmissionButton
Enhanced save button with loading states
- Loading animation
- Disabled state handling
- Success/error feedback

### NotificationMessage
Reusable notification component
- Auto-close functionality
- Manual close for errors
- Consistent styling

## Data Flow

```
User Input (UI) 
    -> workData state
    -> useProfitCalc (pure calculation)
    -> profitResult
    -> UI Display

User Save Action
    -> useReportSubmit (submission logic)
    -> Local Storage + External APIs
    -> Success/Error Notifications
```

## Safety Features

### 1. Input Validation
- Type checking with TypeScript
- Runtime validation functions
- Optional chaining throughout

### 2. Error Handling
- Try-catch blocks around all calculations
- Graceful fallbacks to zero values
- User-friendly error messages

### 3. Performance Optimization
- useMemo for expensive calculations
- Debounced monthly data calculation
- Minimal re-renders

## External Integration

### Google Apps Script (GAS)
```typescript
// Endpoint configuration
const API_ENDPOINTS = {
  GAS_WEBAPP: process.env.NEXT_PUBLIC_GAS_WEBAPP_URL
};
```

### AppSheet Integration
```typescript
// Data structure for AppSheet
interface ReportData {
  Date: string;
  TaskName: string;
  Profit: number;
  SavedTime: number;
  Category: 'Store' | 'Customer';
}
```

## Migration Guide

### From Original to Improved
1. **Keep original page.tsx** as backup
2. **Use page-improved-fixed.tsx** as new implementation
3. **Gradually migrate** settings and data
4. **Test all calculations** before deployment

### Component Migration
1. Extract UI components to `src/components/ui/`
2. Extract business logic to `src/hooks/`
3. Maintain original styling exactly
4. Add TypeScript types for safety

## Future Enhancements

### 1. Component Library
- Create comprehensive component library
- Add storybook documentation
- Implement design tokens

### 2. Advanced Analytics
- Add trend analysis
- Implement forecasting
- Create dashboard visualizations

### 3. Mobile App
- React Native implementation
- Offline data synchronization
- Push notifications

## Testing Strategy

### 1. Unit Tests
- Calculation logic validation
- Hook behavior testing
- Component rendering tests

### 2. Integration Tests
- End-to-end user workflows
- External API integration
- Data persistence validation

### 3. User Acceptance Testing
- Field technician feedback
- Performance testing on devices
- Accessibility compliance

## Performance Monitoring

### 1. Key Metrics
- Calculation time (< 16ms for 60fps)
- Memory usage
- API response times

### 2. Error Tracking
- Calculation failures
- API errors
- User interaction issues

## Security Considerations

### 1. Data Protection
- Local storage encryption
- API authentication
- Input sanitization

### 2. Privacy
- No personal data collection
- Anonymous usage analytics
- GDPR compliance

---

**Version**: 2.0  
**Last Updated**: 2026-04-12  
**Maintainer**: MEKADIGI-FLOW Team  
**Experience**: 18 years field maintenance
