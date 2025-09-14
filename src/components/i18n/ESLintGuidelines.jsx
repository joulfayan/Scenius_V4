import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, CheckCircle, XCircle, Code } from 'lucide-react';

/**
 * ESLint i18n Guidelines Component
 * 
 * This component documents the i18n development guidelines and ESLint rules
 * that should be implemented to enforce proper translation usage.
 */

export const ESLintGuidelines = () => {
  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-[var(--fg)] mb-2">i18n Development Guidelines</h1>
        <p className="text-[var(--fg-muted)]">Enforce proper translation usage with ESLint</p>
      </div>

      <Card className="bg-[var(--surface-1)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[var(--fg)]">
            <AlertTriangle className="w-5 h-5 text-[var(--warn)]" />
            ESLint Configuration Needed
          </CardTitle>
        </CardHeader>
        <CardContent className="text-[var(--fg)]">
          <p className="mb-4">
            The following ESLint rules should be added to enforce i18n best practices:
          </p>
          
          <div className="bg-[var(--surface-2)] p-4 rounded-lg">
            <code className="text-sm">
              {`"rules": {
  "i18next/no-literal-string": ["error", {
    "validateTemplate": true,
    "onlyAttribute": false,
    "ignoreAttribute": [
      "id", "key", "className", "testid", "data-testid", "href", "src", "to",
      "role", "name", "type", "value", "aria-*", "data-*"
    ],
    "ignoreCallee": ["t", "translate", "i18n.t"],
    "ignore": [
      "^#[0-9A-Fa-f]{3,6}$",
      "^[0-9]+$", 
      "^https?://",
      "^[A-Z0-9_-]{2,}$"
    ]
  }]
}`}
            </code>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-[var(--surface-1)] border-[var(--line)]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[var(--error)]">
              <XCircle className="w-5 h-5" />
              Bad Examples
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="bg-red-50 dark:bg-red-950/20 p-3 rounded border-l-4 border-red-500">
                <code className="text-[var(--fg)]">{`<h1>Welcome back!</h1>`}</code>
              </div>
              <div className="bg-red-50 dark:bg-red-950/20 p-3 rounded border-l-4 border-red-500">
                <code className="text-[var(--fg)]">{`<Button>New Project</Button>`}</code>
              </div>
              <div className="bg-red-50 dark:bg-red-950/20 p-3 rounded border-l-4 border-red-500">
                <code className="text-[var(--fg)]">{`toast.success("Saved!")`}</code>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[var(--surface-1)] border-[var(--line)]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[var(--ok)]">
              <CheckCircle className="w-5 h-5" />
              Good Examples
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="bg-green-50 dark:bg-green-950/20 p-3 rounded border-l-4 border-green-500">
                <code className="text-[var(--fg)]">{`<h1>{t('common.welcome_back')}</h1>`}</code>
              </div>
              <div className="bg-green-50 dark:bg-green-950/20 p-3 rounded border-l-4 border-green-500">
                <code className="text-[var(--fg)]">{`<Button>{t('common.new_project')}</Button>`}</code>
              </div>
              <div className="bg-green-50 dark:bg-green-950/20 p-3 rounded border-l-4 border-green-500">
                <code className="text-[var(--fg)]">{`toast.success(t('common.saved'))`}</code>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-[var(--surface-1)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[var(--fg)]">
            <Code className="w-5 h-5" />
            Translation Key Structure
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-semibold mb-2 text-[var(--fg)]">Namespaces:</h4>
              <ul className="space-y-1 text-[var(--fg-muted)]">
                <li><code>common.*</code> - Shared UI elements</li>
                <li><code>nav.*</code> - Navigation items</li>
                <li><code>dashboard.*</code> - Dashboard content</li>
                <li><code>projects.*</code> - Project management</li>
                <li><code>script.*</code> - Script editor</li>
                <li><code>budget.*</code> - Budget features</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2 text-[var(--fg)]">Examples:</h4>
              <ul className="space-y-1 text-[var(--fg-muted)]">
                <li><code>common.save</code></li>
                <li><code>nav.dashboard</code></li>
                <li><code>projects.create_new</code></li>
                <li><code>dashboard.recent_projects</code></li>
                <li><code>script.new_scene</code></li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-[var(--surface-1)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="text-[var(--fg)]">What Gets Ignored</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-[var(--fg-muted)]">
            <p className="mb-3">The ESLint rule automatically ignores these patterns:</p>
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <h5 className="font-medium text-[var(--fg)] mb-1">Technical:</h5>
                <ul className="space-y-1 text-xs">
                  <li>Hex colors: <code>#ff0000</code></li>
                  <li>Numbers: <code>42</code></li>
                  <li>URLs: <code>https://...</code></li>
                  <li>Emails: <code>user@domain.com</code></li>
                </ul>
              </div>
              <div>
                <h5 className="font-medium text-[var(--fg)] mb-1">CSS:</h5>
                <ul className="space-y-1 text-xs">
                  <li>Pixels: <code>10px</code></li>
                  <li>Rems: <code>2rem</code></li>
                  <li>Percentages: <code>100%</code></li>
                  <li>Variables: <code>var(--color)</code></li>
                </ul>
              </div>
              <div>
                <h5 className="font-medium text-[var(--fg)] mb-1">Attributes:</h5>
                <ul className="space-y-1 text-xs">
                  <li>className</li>
                  <li>id, key</li>
                  <li>data-*, aria-*</li>
                  <li>href, src, to</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-[var(--surface-1)] border-[var(--line)]">
        <CardHeader>
          <CardTitle className="text-[var(--fg)]">Development Workflow</CardTitle>
        </CardHeader>
        <CardContent className="text-[var(--fg)]">
          <ol className="list-decimal list-inside space-y-2 text-sm">
            <li>Write components using <code>t()</code> from the start</li>
            <li>Add translation keys to the appropriate namespace</li>
            <li>Test in both English and Arabic modes</li>
            <li>Run linter to catch any missed strings</li>
            <li>Ensure CI passes before merging</li>
          </ol>
          
          <div className="mt-4 p-3 bg-[var(--surface-2)] rounded-lg">
            <p className="text-xs text-[var(--fg-muted)] mb-2">Recommended VSCode snippet:</p>
            <code className="text-xs">
              {`"i18n": {
  "prefix": "t",
  "body": ["{t('$1')}"],
  "description": "i18n translation"
}`}
            </code>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ESLintGuidelines;