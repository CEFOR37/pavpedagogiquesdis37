import { GoogleGenAI, Type } from '@google/genai';
import { Module, ArchitectureItem, BudgetEstimation } from '../types';

export const analyzeArchitecture = async (module: Module, apiKey: string): Promise<ArchitectureItem> => {
  const ai = new GoogleGenAI({ apiKey });
  const schema = {
    type: Type.OBJECT,
    properties: {
      niveaux: { type: Type.NUMBER },
      fondations: { type: Type.STRING },
      toiture: { type: Type.STRING },
      sousSol: { type: Type.BOOLEAN },
      structurePrincipale: { type: Type.STRING },
      isolationThermique: { type: Type.STRING },
      contraintesSpecifiques: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      },
      notesArchitecte: { type: Type.STRING }
    },
    required: ["niveaux", "fondations", "toiture", "sousSol", "structurePrincipale", "isolationThermique", "contraintesSpecifiques", "notesArchitecte"],
  };

  const response = await ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: [{
      role: 'user',
      parts: [
        { text: `Data: ${JSON.stringify({
            type: module.type,
            surfaceRDC: module.surface,
            specificationsManuelles: module.architectureSpecs,
            label: module.name,
            risks: module.risks,
            scenarios: module.scenarios
        })}` }
      ]
    }],
    config: {
      systemInstruction: `Tu es un Architecte et Dessinateur expert en construction de bâtiments techniques spécialisés professionnels, notamment pour les services d'incendie et de secours (SDIS) ou les plateaux techniques ambitieux.
Tu t'adresses souvent à des novices et dois sécuriser/affiner leurs choix (par exemple, choix de charpente, options PV).
À partir des informations et spécifications saisies par l'utilisateur, génère une constitution architecturale d'ingénierie détaillée, solide et très réaliste. Elle doit guider les arbitrages futurs.
Réponds UNIQUEMENT en JSON valide, sans markdown, sans commentaires.`,
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: schema,
    }
  });

  if (!response.text) throw new Error("No response text");
  return JSON.parse(response.text) as ArchitectureItem;
};

export const estimateBudget = async (module: Module, apiKey: string): Promise<BudgetEstimation> => {
  const ai = new GoogleGenAI({ apiKey });
  const schema = {
    type: Type.OBJECT,
    properties: {
      postes: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            nom: { type: Type.STRING },
            coutMin: { type: Type.NUMBER },
            coutMax: { type: Type.NUMBER },
            unite: { type: Type.STRING },
            quantite: { type: Type.NUMBER },
            hypotheses: { type: Type.STRING }
          },
          required: ["nom", "coutMin", "coutMax", "unite", "quantite", "hypotheses"]
        }
      },
      totalMin: { type: Type.NUMBER },
      totalMax: { type: Type.NUMBER },
      indiceConfiance: { type: Type.NUMBER }, // 1-5
      alertes: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      },
      sources: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      },
      referencesDePrix: { type: Type.STRING }
    },
    required: ["postes", "totalMin", "totalMax", "indiceConfiance", "alertes", "sources", "referencesDePrix"],
  };

  const response = await ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: [{
      role: 'user',
      parts: [
        { text: `Data: ${JSON.stringify({
            type: module.type,
            surfaceRDC: module.surface,
            specificationsManuelles: module.architectureSpecs,
            constitutionIA: module.architecture,
            risks: module.risks,
            label: module.name
        })}` }
      ]
    }],
    config: {
      systemInstruction: `Tu es un Économiste de la construction certifié spécialisé dans les bâtiments techniques publics en France (marchés publics, cadre SDIS).
L'estimation que tu génères sera présentée à un comité d'arbitrage budgétaire. Tes coûts estimatifs doivent donc être d'un très grand réalisme et se baser sur l'indice du coût de la construction réel. Prends en compte les surfaces (RDC, étages, sous-sol, combles aménagés), les matériaux (bois, métalm, béton banché) et les équipements supplémentaires (bornes, PV, charpentes).
Fournis une ventilation budgétaire très pointue (gros oeuvre, menuiseries, fluides/CVC, électricité, aménagement spécifique).
Réponds UNIQUEMENT en JSON valide, sans markdown, sans commentaires.`,
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: schema,
    }
  });

  if (!response.text) throw new Error("No response text");
  return JSON.parse(response.text) as BudgetEstimation;
};
