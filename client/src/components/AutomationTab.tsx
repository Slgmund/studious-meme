import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Copy, Eye, EyeOff, Trash2, Plus } from "lucide-react";

export default function AutomationTab() {
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [showNewKeyForm, setShowNewKeyForm] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());

  const handleGenerateKey = () => {
    if (!newKeyName.trim()) return;
    // TODO: Call backend to generate API key
    setApiKeys([
      ...apiKeys,
      {
        id: Math.random().toString(),
        name: newKeyName,
        key: "burncap_" + Math.random().toString(36).substring(7),
        created: new Date().toLocaleDateString(),
      },
    ]);
    setNewKeyName("");
    setShowNewKeyForm(false);
  };

  const toggleKeyVisibility = (id: string) => {
    const newVisible = new Set(visibleKeys);
    if (newVisible.has(id)) {
      newVisible.delete(id);
    } else {
      newVisible.add(id);
    }
    setVisibleKeys(newVisible);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="section-title">AUTOMATION & API</h2>
        <p className="text-muted-foreground mb-6">
          Generate API keys for programmatic access and configure webhooks for render notifications.
        </p>
      </div>

      {/* API Keys Section */}
      <Card className="p-6 bg-card border-border">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-accent" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif" }}>
            API KEYS
          </h3>
          <Button
            onClick={() => setShowNewKeyForm(!showNewKeyForm)}
            className="btn-secondary text-sm"
          >
            <Plus className="mr-2 h-4 w-4" />
            NEW KEY
          </Button>
        </div>

        {showNewKeyForm && (
          <div className="mb-6 p-4 bg-muted/30 rounded space-y-3">
            <Input
              placeholder="Key name (e.g., 'Production', 'Testing')"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              className="input-field"
            />
            <div className="flex gap-2">
              <Button onClick={handleGenerateKey} className="btn-primary flex-1">
                GENERATE
              </Button>
              <Button onClick={() => setShowNewKeyForm(false)} className="btn-secondary flex-1">
                CANCEL
              </Button>
            </div>
          </div>
        )}

        {apiKeys.length === 0 ? (
          <p className="text-muted-foreground text-sm">No API keys yet. Create one to get started.</p>
        ) : (
          <div className="space-y-3">
            {apiKeys.map((key) => (
              <div key={key.id} className="flex items-center gap-2 p-3 bg-muted/30 rounded">
                <div className="flex-1">
                  <p className="font-mono text-sm font-bold">{key.name}</p>
                  <p className="text-xs text-muted-foreground">{key.created}</p>
                </div>
                <div className="flex gap-2">
                  <input
                    type={visibleKeys.has(key.id) ? "text" : "password"}
                    value={key.key}
                    readOnly
                    className="input-field w-40 text-xs"
                  />
                  <button
                    onClick={() => toggleKeyVisibility(key.id)}
                    className="p-2 hover:bg-muted rounded"
                  >
                    {visibleKeys.has(key.id) ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                  <button
                    onClick={() => copyToClipboard(key.key)}
                    className="p-2 hover:bg-muted rounded"
                  >
                    <Copy size={16} />
                  </button>
                  <button
                    onClick={() => setApiKeys(apiKeys.filter((k) => k.id !== key.id))}
                    className="p-2 hover:bg-muted rounded text-destructive"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Webhook Configuration */}
      <Card className="p-6 bg-card border-border">
        <h3 className="text-lg font-bold text-accent mb-4" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif" }}>
          WEBHOOK CONFIGURATION
        </h3>
        <div className="space-y-3">
          <div>
            <label className="label-mono mb-2 block">Webhook URL</label>
            <Input
              placeholder="https://your-domain.com/webhook"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              className="input-field"
            />
            <p className="text-xs text-muted-foreground mt-2">
              POST requests will be sent to this URL when a render job completes.
            </p>
          </div>
          <Button className="btn-primary w-full">SAVE WEBHOOK</Button>
        </div>
      </Card>

      {/* API Documentation */}
      <Card className="p-6 bg-card border-border">
        <h3 className="text-lg font-bold text-accent mb-4" style={{ fontFamily: "'Bebas Neue', 'Barlow Condensed', sans-serif" }}>
          API ENDPOINTS
        </h3>
        <div className="space-y-4 text-sm">
          <div className="p-3 bg-muted/30 rounded font-mono">
            <p className="text-accent font-bold mb-1">POST /api/render</p>
            <p className="text-muted-foreground">Submit a video rendering job</p>
            <pre className="text-xs mt-2 overflow-x-auto">
{`{
  "videoFileKeys": ["s3://..."],
  "audioFileKey": "s3://...",
  "captionStyle": { "preset": "IMPACT" },
  "quality": "standard"
}`}
            </pre>
          </div>

          <div className="p-3 bg-muted/30 rounded font-mono">
            <p className="text-accent font-bold mb-1">GET /api/job/:id</p>
            <p className="text-muted-foreground">Get job status and progress</p>
          </div>

          <div className="p-3 bg-muted/30 rounded font-mono">
            <p className="text-accent font-bold mb-1">GET /api/job/:id/download</p>
            <p className="text-muted-foreground">Download completed video (with token)</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
