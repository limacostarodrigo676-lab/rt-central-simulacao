"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const links = [
  ["INSS", "Beneficiário do INSS"],
  ["Conta de Luz", "Crédito parcelado na fatura de energia"],
  ["Cartão Consignado", "Desconto direto na folha/benefício"],
  ["Prefeitura", "Servidor municipal"],
  ["CLT", "Trabalhador registrado"],
  ["Servidor Público", "Servidor público"],
];

const LUZ = "Conta de Luz";
const INSS = "INSS";

// Conta de Luz: o cliente informa os dados da pré-análise (classificação,
// CEP, estado e cidade). Nenhum nome de parceiro ou de companhia de energia
// aparece para o cliente — a companhia é identificada internamente pelo CEP.
const energyClasses = [
  ["Residencial", "Casa ou apartamento"],
  ["Rural", "Imóvel rural"],
  ["Comercial", "Empresa ou comércio"],
];
const UFS = [
  "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA",
  "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
];

const onlyDigits = (v: string) => v.replace(/\D/g, "");
function maskCpf(v: string) {
  const d = onlyDigits(v).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}
function isValidCpf(v: string) {
  const d = onlyDigits(v);
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  for (const len of [9, 10]) {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const check = ((sum * 10) % 11) % 10;
    if (check !== Number(d[len])) return false;
  }
  return true;
}
function maskCep(v: string) {
  const d = onlyDigits(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}
function ageFrom(date: string) {
  const birth = new Date(`${date}T12:00:00`);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;
  return age;
}

const energySituations = [
  ["No meu nome e em dia", "Sem faturas atrasadas"],
  ["No meu nome, com atraso", "Uma ou mais faturas vencidas"],
  ["No nome de outra pessoa", "Familiar, cônjuge ou proprietário"],
];

const values = ["R$ 5 mil", "R$ 10 mil", "R$ 15 mil", "R$ 20 mil", "R$ 30 mil+"];
const cardValues = [
  "Até R$ 1.000",
  "Até R$ 2.000",
  "Até R$ 3.000",
  "Mais de R$ 3.000",
  "Refinanciamento",
  "Cartão com saque complementar",
];
const parcels = [
  "Até R$ 200",
  "R$ 200 a R$ 300",
  "R$ 300 a R$ 500",
  "R$ 500 a R$ 800",
  "Acima de R$ 800",
];

const MAX_FILE_BYTES = 8 * 1024 * 1024; // limite do Netlify Forms por envio

function encodeForm(data: Record<string, string>) {
  return Object.keys(data)
    .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(data[key])}`)
    .join("&");
}

const highlighted = ["INSS", "Cartão Consignado"];

// Vínculos clicáveis no simulador. Os demais aparecem apagados ("Em breve no
// simulador") e o cliente é direcionado ao WhatsApp. Para liberar de novo,
// basta incluir o nome aqui.
const enabledLinks = links.map(([label]) => label);
const WHATSAPP_URL =
  "https://wa.me/5544991848645?text=" +
  encodeURIComponent("Olá! Vi o simulador da RT e quero saber mais sobre outras opções de crédito.");

const icons: Record<string, ReactNode> = {
  INSS: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="5" r="2.6" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3 14c0-2.8 2.2-4.6 5-4.6s5 1.8 5 4.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  "Cartão Consignado": (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="1.5" y="3.5" width="13" height="9" rx="1.8" stroke="currentColor" strokeWidth="1.5" />
      <path d="M1.5 6.5h13" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  Prefeitura: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M2 14V6l6-3.5L14 6v8" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M6 14v-4h4v4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  ),
  CLT: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <rect x="1.5" y="5" width="13" height="8.3" rx="1.6" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5.5 5V3.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3V5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  [LUZ]: (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M8 1.8a4.4 4.4 0 0 0-2.6 8c.5.4.8.9.8 1.5v.5h3.6v-.5c0-.6.3-1.1.8-1.5A4.4 4.4 0 0 0 8 1.8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M6.3 14.2h3.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  "Servidor Público": (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M8 1.6 13.5 3.6v4.1c0 3.4-2.3 5.9-5.5 6.7-3.2-.8-5.5-3.3-5.5-6.7V3.6L8 1.6Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M5.8 8l1.6 1.6 3-3.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="back" onClick={onClick} type="button" aria-label="Voltar para a etapa anterior">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Voltar
    </button>
  );
}

export default function Home() {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [link, setLink] = useState("");
  const [value, setValue] = useState("");
  const [parcel, setParcel] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bill, setBill] = useState("");
  const [billFile, setBillFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [cpf, setCpf] = useState("");
  const [birth, setBirth] = useState("");
  const [cep, setCep] = useState("");
  const [uf, setUf] = useState("");
  const [city, setCity] = useState("");
  const [cepStatus, setCepStatus] = useState<"" | "loading" | "error">("");
  const [inssAge, setInssAge] = useState("");
  const [inssInstallments, setInssInstallments] = useState("");
  const [consent, setConsent] = useState(false);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);

  const prefersReducedMotion = useReducedMotion();
  const isLuz = link === LUZ;
  const isINSS = link === INSS;
  const age = birth ? ageFrom(birth) : null;
  const cpfOk = isValidCpf(cpf);
  const luzReady = !isLuz || (cpfOk && !!birth && onlyDigits(cep).length === 8 && !!uf && !!city.trim());

  async function lookupCep(raw: string) {
    const d = onlyDigits(raw);
    if (d.length !== 8) return;
    setCepStatus("loading");
    try {
      const res = await fetch(`https://viacep.com.br/ws/${d}/json/`);
      const data = await res.json();
      if (data.erro) throw new Error("cep");
      setUf(data.uf || "");
      setCity(data.localidade || "");
      setCepStatus("");
    } catch {
      setCepStatus("error");
    }
  }

  const go = () => {
    setDirection(1);
    setStep((current) => Math.min(4, current + 1));
  };
  const back = () => {
    setDirection(-1);
    setStep((current) => Math.max(1, current - 1));
  };

  // Seleciona a opção e já avança a etapa sozinho (um clique só) — o pequeno
  // atraso é só pra dar tempo do usuário ver o card ficar verde antes de
  // trocar de tela.
  const selectAndGo = (setter: (value: string) => void, item: string) => {
    setter(item);
    window.setTimeout(go, 180);
  };

  async function submitLead() {
    setSending(true);
    setSendError(false);
    const payload = {
      "form-name": "simulador-lead",
      vinculo: link,
      valor: value,
      parcela: parcel,
      nome: name,
      whatsapp: phone,
      conta_luz: isLuz ? bill : "",
      cpf: isLuz ? cpf : "",
      nascimento: isLuz ? birth : "",
      cep: isLuz ? cep : "",
      estado: isLuz ? uf : "",
      cidade: isLuz ? city : "",
      idade: isLuz ? (age !== null ? String(age) : "") : isINSS ? inssAge : "",
      parcelas_pagas: isINSS ? inssInstallments : "",
    };
    const results = await Promise.allSettled([
      isLuz && billFile
        ? fetch("/simulador/__forms.html", {
            method: "POST",
            body: (() => {
              const data = new FormData();
              Object.entries(payload).forEach(([key, val]) => data.append(key, val));
              data.append("fatura", billFile);
              return data;
            })(),
          })
        : fetch("/simulador/__forms.html", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: encodeForm(payload),
          }),
      fetch("https://rt-central-simulacao.netlify.app/.netlify/functions/notify-whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vinculo: link,
          valor: value,
          parcela: parcel,
          nome: name,
          whatsapp: phone,
          conta_luz: isLuz ? bill : "",
          fatura_anexada: isLuz && billFile ? "sim" : "nao",
          cpf: isLuz ? cpf : "",
          idade: isLuz ? (age !== null ? String(age) : "") : isINSS ? inssAge : "",
          parcelas_pagas: isINSS ? inssInstallments : "",
          estado: isLuz ? uf : "",
          cidade: isLuz ? city : "",
        }),
      }),
    ]);
    const emailFailed = results[0].status === "rejected" || (results[0].status === "fulfilled" && !results[0].value.ok);
    if (emailFailed) {
      console.error("Falha ao enviar lead para o Netlify Forms");
      setSendError(true);
    }
    // Falha no aviso de WhatsApp não bloqueia o fluxo nem mostra erro pro lead;
    // o Netlify Forms (e-mail) é o canal garantido.
    setSending(false);
    setSent(true);
  }

  const stepVariants = {
    enter: (dir: number) => ({ x: prefersReducedMotion ? 0 : dir > 0 ? 28 : -28, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: prefersReducedMotion ? 0 : dir > 0 ? -28 : 28, opacity: 0 }),
  };
  const stepTransition = prefersReducedMotion
    ? { duration: 0.12 }
    : { type: "spring" as const, bounce: 0, duration: 0.38 };

  return (
    <main className="page">
      <section className="shell">
        <header className="header">
          <img src="/simulador/rt-logo.png" alt="RT Soluções Financeiras" className="logo-main" />
          <div className="partner">
            <span>Parceiro</span>
            <img src="/simulador/pentagono-logo.png" alt="Pentágono Soluções Financeiras" />
          </div>
        </header>

        <div className="hero">
          <span>ATENDIMENTO ESPECIALIZADO</span>
          <h1>Seu próximo passo para uma vida financeira mais tranquila.</h1>
          <p>Consulte possibilidades de crédito de forma simples e segura.</p>
        </div>

        {!sent && (
          <div className="progress">
            <motion.i
              animate={{ width: `${step * 25}%` }}
              transition={prefersReducedMotion ? { duration: 0.12 } : { type: "spring", bounce: 0, duration: 0.4 }}
            />
          </div>
        )}

        <AnimatePresence mode="wait" custom={direction} initial={false}>
          {sent ? (
            <motion.div
              key="success"
              className="card success"
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={stepTransition}
            >
              <motion.div
                className="check"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0.12 }
                    : { type: "spring", bounce: 0.3, duration: 0.5, delay: 0.05 }
                }
              >
                ✓
              </motion.div>
              <small>CONSULTA RECEBIDA</small>
              <h2>Recebemos seus dados.</h2>
              <p>
                Um consultor poderá entrar em contato para dar continuidade à
                consulta. O preenchimento não garante aprovação ou contratação.
              </p>
              {sendError && (
                <p className="warn">
                  Não conseguimos confirmar o envio automático — se não formos
                  contato em breve, chama no WhatsApp.
                </p>
              )}
              <button className="primary" onClick={() => window.location.reload()}>
                Nova consulta
              </button>
            </motion.div>
          ) : (
            <motion.div
              key={step}
              className="card"
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={stepTransition}
            >
              {step === 1 && (
                <>
                  <small>ETAPA 1 DE 4</small>
                  <h2>Qual é o seu vínculo?</h2>
                  <p>Selecione uma opção para começar.</p>
                  <div className="grid">
                    {links.map(([label, description]) => {
                      const enabled = enabledLinks.includes(label);
                      return (
                      <button
                        className={enabled ? (link === label ? "choice active" : "choice") : "choice disabled"}
                        disabled={!enabled}
                        aria-disabled={!enabled}
                        onClick={() => {
                          if (!enabled) return;
                          if (label !== link) {
                            setValue("");
                            setParcel("");
                          }
                          selectAndGo(setLink, label);
                        }}
                        key={label}
                        type="button"
                      >
                        {enabled && highlighted.includes(label) && (
                          <span className="choice-badge">Mais procurado</span>
                        )}
                        {!enabled && <span className="choice-badge soon">Em breve no simulador</span>}
                        <span className="choice-icon">{icons[label]}</span>
                        <b>{label}</b>
                        <span>{description}</span>
                      </button>
                      );
                    })}
                  </div>
                  {enabledLinks.length < links.length && (
                    <p className="other-help">
                      Tem interesse em INSS, consignado ou outra opção?{" "}
                      <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                        Fale com a gente no WhatsApp
                      </a>
                    </p>
                  )}
                </>
              )}

              {step === 2 && (
                <>
                  <BackButton onClick={back} />
                  <small>ETAPA 2 DE 4</small>
                  <h2>
                    {isLuz
                      ? "Qual é a classificação da sua conta de luz?"
                      : link === "Cartão Consignado"
                        ? "Qual valor ou operação você procura?"
                        : "Quanto você gostaria de consultar?"}
                  </h2>
                  <p>
                    {isLuz
                      ? "Aparece na sua fatura de energia, perto dos dados do imóvel."
                      : link === "Cartão Consignado"
                        ? "Escolha uma opção abaixo."
                        : "Escolha uma faixa aproximada."}
                  </p>
                  {isLuz && (
                    <div className="grid">
                      {energyClasses.map(([label, description]) => (
                        <button
                          className={value === label ? "choice active" : "choice"}
                          onClick={() => selectAndGo(setValue, label)}
                          key={label}
                          type="button"
                        >
                          <b>{label}</b>
                          <span>{description}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {!isLuz && (
                  <div className="grid">
                    {(link === "Cartão Consignado" ? cardValues : values).map((item) => (
                      <button
                        className={value === item ? "choice active" : "choice"}
                        onClick={() => selectAndGo(setValue, item)}
                        key={item}
                        type="button"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                  )}
                </>
              )}

              {step === 3 && isLuz && (
                <>
                  <BackButton onClick={back} />
                  <small>ETAPA 3 DE 4</small>
                  <h2>Como está a sua conta de luz?</h2>
                  <p>
                    {value === "Residencial"
                      ? "O valor liberado depende da sua conta de energia e da análise de crédito."
                      : "Essa modalidade é para contas residenciais. Um consultor vai verificar outras opções para você."}
                  </p>
                  <div className="grid">
                    {energySituations.map(([label, description]) => (
                      <button
                        className={parcel === label ? "choice active" : "choice"}
                        onClick={() => selectAndGo(setParcel, label)}
                        key={label}
                        type="button"
                      >
                        <b>{label}</b>
                        <span>{description}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {step === 3 && !isLuz && (
                <>
                  <BackButton onClick={back} />
                  <small>ETAPA 3 DE 4</small>
                  <h2>Qual parcela cabe no seu orçamento?</h2>
                  <p>Essa informação ajuda a direcionar a consulta.</p>
                  <div className="grid">
                    {parcels.map((item) => (
                      <button
                        className={parcel === item ? "choice active" : "choice"}
                        onClick={() => selectAndGo(setParcel, item)}
                        key={item}
                        type="button"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <BackButton onClick={back} />
                  <small>ÚLTIMA ETAPA</small>
                  <h2>Como podemos falar com você?</h2>
                  <p>Preencha seus dados para continuar.</p>
                  <label>
                    {isLuz ? "Nome completo" : "Nome"}
                    <input
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Seu nome"
                    />
                  </label>
                  <label>
                    WhatsApp
                    <input
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="(00) 00000-0000"
                      inputMode="tel"
                    />
                  </label>
                  {isINSS && (
                    <>
                      <div className="row2">
                        <label>
                          Idade
                          <input
                            value={inssAge}
                            onChange={(event) => setInssAge(onlyDigits(event.target.value).slice(0, 3))}
                            placeholder="Ex.: 65"
                            inputMode="numeric"
                          />
                        </label>
                        <label>
                          Parcelas já pagas no contrato atual
                          <select
                            value={inssInstallments}
                            onChange={(event) => setInssInstallments(event.target.value)}
                          >
                            <option value="">Selecione</option>
                            <option value="Menos de 12">Menos de 12</option>
                            <option value="12 ou mais">12 ou mais</option>
                          </select>
                        </label>
                      </div>
                      {inssInstallments === "Menos de 12" && (
                        <p className="warn">
                          Para portabilidade, o ideal é ter ao menos 12 parcelas pagas no contrato atual. Um
                          consultor pode avaliar outras opções de crédito disponíveis pra você.
                        </p>
                      )}
                    </>
                  )}
                  {isLuz && (
                    <>
                      <div className="row2">
                        <label>
                          CPF do titular da conta
                          <input
                            value={cpf}
                            onChange={(event) => setCpf(maskCpf(event.target.value))}
                            placeholder="000.000.000-00"
                            inputMode="numeric"
                            aria-invalid={cpf.length === 14 && !cpfOk}
                          />
                        </label>
                        <label>
                          Data de nascimento
                          <input
                            type="date"
                            value={birth}
                            onChange={(event) => setBirth(event.target.value)}
                            max={new Date().toISOString().slice(0, 10)}
                          />
                        </label>
                      </div>
                      {cpf.length === 14 && !cpfOk && <p className="warn">CPF inválido. Confira os números.</p>}
                      {age !== null && (age < 21 || age > 84) && (
                        <p className="warn">
                          Essa modalidade atende de 21 a 84 anos. Um consultor pode verificar outras opções.
                        </p>
                      )}
                      <label>
                        CEP do imóvel da conta
                        <input
                          value={cep}
                          onChange={(event) => {
                            const masked = maskCep(event.target.value);
                            setCep(masked);
                            if (onlyDigits(masked).length === 8) lookupCep(masked);
                          }}
                          placeholder="00000-000"
                          inputMode="numeric"
                        />
                      </label>
                      {cepStatus === "loading" && <p className="hint">Buscando endereço…</p>}
                      {cepStatus === "error" && (
                        <p className="warn">Não encontramos esse CEP. Preencha estado e cidade abaixo.</p>
                      )}
                      <div className="row2 uf-city">
                        <label>
                          Estado
                          <select value={uf} onChange={(event) => setUf(event.target.value)}>
                            <option value="">UF</option>
                            {UFS.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Cidade
                          <input
                            value={city}
                            onChange={(event) => setCity(event.target.value)}
                            placeholder="Sua cidade"
                          />
                        </label>
                      </div>
                      <label>
                        Valor da última conta de luz (opcional)
                        <input
                          value={bill}
                          onChange={(event) => setBill(event.target.value)}
                          placeholder="Ex.: R$ 150"
                          inputMode="decimal"
                        />
                      </label>
                      <label className={billFile ? "upload done" : "upload"}>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(event) => {
                            const file = event.target.files?.[0] ?? null;
                            if (file && file.size > MAX_FILE_BYTES) {
                              setFileError("Arquivo muito grande. Envie uma foto ou PDF de até 8 MB.");
                              setBillFile(null);
                              event.target.value = "";
                              return;
                            }
                            setFileError("");
                            setBillFile(file);
                          }}
                        />
                        <span className="upload-icon" aria-hidden="true">
                          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                            <path d="M9 12V3M5.5 6.5 9 3l3.5 3.5M3 12.5v1.7c0 .7.6 1.3 1.3 1.3h9.4c.7 0 1.3-.6 1.3-1.3v-1.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                        <span className="upload-text">
                          <b>{billFile ? billFile.name : "Anexar a conta de luz (opcional)"}</b>
                          <span>{billFile ? "Toque para trocar o arquivo" : "Foto ou PDF da última fatura — agiliza a análise"}</span>
                        </span>
                      </label>
                      {fileError && <p className="warn">{fileError}</p>}
                      <p className="note">
                        {parcel === "No nome de outra pessoa"
                          ? "Essa modalidade exige que a conta esteja no nome de quem contrata. Um consultor vai te explicar as alternativas."
                          : "Requisitos: ser titular da conta, ter de 21 a 84 anos e contratar pelo celular, com selfie e assinatura digital. Sujeito a análise de crédito."}
                      </p>
                    </>
                  )}
                  <label className="consent">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(event) => setConsent(event.target.checked)}
                    />
                    Concordo com o contato referente a esta solicitação e com o
                    tratamento dos dados conforme a política de privacidade.
                  </label>
                  <button
                    className="primary"
                    disabled={!name || !phone || !consent || !luzReady || sending}
                    onClick={submitLead}
                  >
                    {sending ? (
                      <>
                        Enviando
                        <span className="dots">
                          <span />
                          <span />
                          <span />
                        </span>
                      </>
                    ) : (
                      "Enviar consulta"
                    )}
                  </button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="trust">
          <b>RT Soluções Financeiras</b>
          <span>Atendimento especializado • Simulação gratuita</span>
        </div>

        <div className="institutional">
          <div className="inst-card">
            <h3>Mais possibilidades para você</h3>
            <p>
              Trabalhamos com <span className="stat-number">43 bancos parceiros</span>,
              ampliando as possibilidades de encontrar uma solução adequada ao
              seu perfil.
            </p>
          </div>

          <div className="inst-card compromisso">
            <h3>Compromisso com o mercado financeiro</h3>
            <p>
              Atuamos em conformidade com as práticas do setor financeiro e
              mantemos vínculo associativo com a FEBRABAN (Federação
              Brasileira de Bancos), reforçando o compromisso com a
              transparência e a ética na intermediação de crédito.
            </p>
          </div>

          <div className="welcome">
            <span className="welcome-icon">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path
                  d="M3 8.6c0-3 2.6-5.4 6-5.4s6 2.4 6 5.4c0 3-2.6 5.4-6 5.4-.8 0-1.6-.14-2.3-.4L3 14.6l1-2.7A5 5 0 0 1 3 8.6Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="welcome-text">
              <b>Atendimento especializado e acolhedor</b>
              <span>
                Nossa equipe te acompanha do início ao fim da consulta, com
                clareza e sem pressa, para encontrar o que faz sentido pra
                você.
              </span>
            </span>
          </div>
        </div>

        <footer>
          <div className="footer-contact">
            <span>R. Pres. Getúlio Vargas, 180 · Sala 07 · Mandaguaçu – PR</span>
            <span>(44) 99184-8645</span>
          </div>
          <p>As condições dependem de análise e margem disponível.</p>
        </footer>
      </section>
    </main>
  );
}
