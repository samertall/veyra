import { askClaude, aiEnabled } from './ai';
import type { Step, StepType } from './types';

const sid = (i: number) => `s${i + 1}`;

/** Offline heuristic: turns a plain-language process description into workflow steps. */
function heuristic(text: string): Step[] {
  const parts = text
    .split(/\n|(?<=[.;!?])\s+|\bthen\b|\band then\b|,\s*(?=if|when|otherwise)/i)
    .map((p) => p.replace(/^\s*(\d+[.)]|[-*•])\s*/, '').trim())
    .filter((p) => p.length > 3)
    .slice(0, 12);
  const steps: Step[] = [];
  parts.forEach((p, i) => {
    const l = p.toLowerCase();
    let type: StepType = 'set';
    const config: Record<string, any> = {};
    if (/\b(approve|approval|sign[- ]?off|ask|review|confirm|escalate)\b/.test(l)) {
      type = 'approval';
      config.message = p;
    } else if (/\b(if|over|above|below|exceeds?|greater|less than|more than)\b/.test(l) && !/\b(extract|parse|read)\b/.test(l)) {
      type = 'condition';
      const num = p.match(/(\d[\d,.]*)/);
      config.expr = num ? `{{input.amount}} > ${num[1].replace(/,/g, '')}` : '{{input.value}} > 0';
      config.onTrue = 'continue';
      config.onFalse = 'continue';
    } else if (/\b(send|notify|email|post|message|alert|tell|slack)\b/.test(l)) {
      type = 'notify';
      config.message = p;
    } else if (/\b(fetch|get|call|api|lookup|look up|download|pull|query|request|check)\b/.test(l)) {
      type = 'http';
      config.method = 'GET';
      const u = p.match(/https?:\/\/\S+/);
      config.url = u ? u[0] : 'https://httpbin.org/json';
    } else if (/\b(extract|read|parse|find|identify|capture)\b/.test(l)) {
      type = 'extract';
      config.source = '{{input.text}}';
      config.fields = 'value=(\\d+)';
    } else if (/\b(summari[sz]e|classify|draft|write|analy[sz]e|decide|translate|generate)\b/.test(l)) {
      type = 'ai';
      config.prompt = p;
      config.outputVar = 'result';
    } else {
      config.values = JSON.stringify({ [`step${i + 1}`]: p });
    }
    steps.push({ id: sid(i), type, name: p.length > 56 ? p.slice(0, 53) + '…' : p, config, retries: type === 'http' ? 2 : 0 });
  });
  return steps;
}

export async function generateSteps(text: string): Promise<{ steps: Step[]; engine: 'ai' | 'rules' }> {
  if (aiEnabled()) {
    try {
      const out = await askClaude(
        `Convert this business process into a workflow. Return ONLY a JSON array (max 10 items). Each item: {"type": one of http|set|condition|approval|extract|ai|notify|wait, "name": short title, "config": object}.
Config by type: http {method,url}; set {values:{key:"{{input.x}}"}}; condition {expr:"{{input.amount}} > 500", onTrue:"continue"|"stop"|stepId, onFalse:"continue"|"stop"|stepId}; approval {message}; extract {source, fields:"name=regex" per line}; ai {prompt, outputVar}; notify {message}; wait {seconds}.
Step ids are s1, s2, ... in order. Process:\n${text}`,
        'You design safe business workflows. Output valid JSON only, no prose.',
        1800,
      );
      const json = JSON.parse(out.slice(out.indexOf('['), out.lastIndexOf(']') + 1));
      if (Array.isArray(json) && json.length) {
        const types = ['http', 'set', 'condition', 'approval', 'extract', 'ai', 'notify', 'wait'];
        const steps: Step[] = json
          .filter((x) => types.includes(x.type))
          .slice(0, 10)
          .map((x, i) => ({ id: sid(i), type: x.type, name: String(x.name || x.type).slice(0, 80), config: x.config || {}, retries: x.type === 'http' ? 2 : 0 }));
        if (steps.length) return { steps, engine: 'ai' };
      }
    } catch {
      /* fall through to rules */
    }
  }
  return { steps: heuristic(text), engine: 'rules' };
}
