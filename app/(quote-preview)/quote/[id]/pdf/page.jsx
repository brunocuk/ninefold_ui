// app/(quote-preview)/quote/[id]/pdf/page.jsx
// Dedicated PDF Template for Quotes - Professional Invoice Style with Monthly Support

'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { getServiceType } from '@/lib/serviceTemplates';
import { getCompany } from '@/lib/pricingConstants';

export default function QuotePdfTemplate() {
  const params = useParams();
  const [quoteData, setQuoteData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadQuote();

    // Hide header, footer, and cookie consent from root layout
    const style = document.createElement('style');
    style.id = 'hide-layout-elements';
    style.innerHTML = `
      body > header,
      body > footer,
      body > nav,
      #__next > header,
      #__next > footer,
      #__next > nav,
      [data-testid="header"],
      [data-testid="footer"],
      header,
      footer,
      /* CookieYes banner elements */
      .cky-consent-container,
      .cky-consent-bar,
      .cky-btn-revisit-wrapper,
      #cky-consent,
      [data-cky-tag],
      .cky-overlay {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        height: 0 !important;
        overflow: hidden !important;
        position: absolute !important;
        pointer-events: none !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      const styleEl = document.getElementById('hide-layout-elements');
      if (styleEl) styleEl.remove();
    };
  }, [params.id]);

  const loadQuote = async () => {
    try {
      const { data, error } = await supabase
        .from('quotes')
        .select('*')
        .eq('id', params.id)
        .single();

      if (error) throw error;
      setQuoteData(data);
    } catch (error) {
      console.error('Error loading quote:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'white',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif'
      }}>
        <p>Učitavanje...</p>
      </div>
    );
  }

  if (!quoteData) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'white',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif'
      }}>
        <p>Ponuda nije pronađena</p>
      </div>
    );
  }

  const isMonthly = quoteData.quote_type === 'monthly';
  const isEn = quoteData.quote_data?.language === 'en';
  const serviceInfo = getServiceType(quoteData.service_type || 'web_development');
  const company = getCompany(quoteData.issuer_company);

  // UI labels (hr default, en for international quotes via quote_data.language)
  const L = isEn ? {
    title: 'QUOTE',
    titleMonthly: 'MONTHLY QUOTE',
    monthlyBadge: 'Monthly',
    client: 'Client',
    address: 'ADDRESS',
    taxId: 'TAX ID:',
    issueDate: 'Date of issue',
    quoteDate: 'QUOTE DATE',
    validUntil: 'VALID UNTIL',
    type: 'TYPE',
    monthlyService: 'Monthly service',
    overview: 'PROJECT OVERVIEW',
    perMonth: 'per month',
    included: "WHAT'S INCLUDED",
    scope: 'SCOPE OF WORK',
    itemHeader: 'ITEM & DESCRIPTION',
    qty: 'QTY',
    price: 'PRICE',
    total: 'TOTAL',
    unit: '1',
    subtotal: 'Subtotal',
    discount: 'Discount',
    totalDue: 'Total due',
    billing: 'Billing',
    paymentTerms: 'Payment terms',
    firstMonth: 'First month (paid in advance)',
    nextMonths: 'Each following month',
    deposit: 'Deposit (before work begins)',
    onCompletion: 'On project completion',
    note: 'Note',
    monthlyNote: 'The service is billed monthly, in advance. The first month is paid upfront to start the engagement. You can cancel at any time with 30 days notice. This quote is valid for 30 days from the date of issue.',
    projectNote: 'Timelines are indicative and may vary depending on the complexity of specific requirements and the speed of feedback during the project. All projects include regular update calls so you stay informed at every step. This quote is valid for 30 days from the date of issue.',
    owner: 'OWNER'
  } : {
    title: 'PONUDA',
    titleMonthly: 'MJESEČNA PONUDA',
    monthlyBadge: 'Mjesečno',
    client: 'Klijent',
    address: 'ADRESA',
    taxId: 'OIB:',
    issueDate: 'Datum izdavanja',
    quoteDate: 'DATUM PONUDE',
    validUntil: 'VRIJEDI DO',
    type: 'TIP',
    monthlyService: 'Mjesečna usluga',
    overview: 'OPIS PROJEKTA',
    perMonth: 'mjesečno',
    included: 'ŠTO JE UKLJUČENO',
    scope: 'OPSEG RADA',
    itemHeader: 'NAZIV I OPIS',
    qty: 'KOL',
    price: 'CIJENA',
    total: 'UKUPNO',
    unit: '1 kom',
    subtotal: 'Međuzbroj',
    discount: 'Popust',
    totalDue: 'Ukupno za plaćanje',
    billing: 'Način naplate',
    paymentTerms: 'Uvjeti plaćanja',
    firstMonth: 'Prvi mjesec (plaćanje unaprijed)',
    nextMonths: 'Svaki sljedeći mjesec',
    deposit: 'Akontacija (prije početka rada)',
    onCompletion: 'Po završetku projekta',
    note: 'Napomena',
    monthlyNote: 'Usluga se naplaćuje mjesečno, unaprijed. Za početak suradnje potrebno je platiti prvi mjesec. Uslugu možete otkazati u bilo kojem trenutku s 30 dana najave. Ponuda vrijedi 30 dana od datuma izdavanja.',
    projectNote: 'Vremenski planovi su okvirni i mogu varirati ovisno o kompleksnosti specifičnih zahtjeva i brzini povratnih informacija tijekom razvoja. Svi projekti uključuju redovite update sastanke kako biste bili u tijeku sa svakim korakom napretka. Ponuda vrijedi 30 dana od datuma izdavanja.',
    owner: 'VLASNIK'
  };

  const pricing = quoteData.pricing || {};
  const items = pricing.items || [];
  const subtotal = pricing.subtotal || 0;
  const discountRate = pricing.discountRate || 0;
  const discountAmount = pricing.discountAmount || 0;
  const total = pricing.total || 0;
  const depositRate = pricing.depositRate ?? 0.5;
  const monthlyPrice = quoteData.monthly_price || pricing.monthlyPrice || 0;

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(isEn ? 'en-GB' : 'hr-HR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat(isEn ? 'en-GB' : 'hr-HR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount) + ' €';
  };

  // Colors based on quote type
  const accentColor = isMonthly ? '#A855F7' : '#00CC76';
  const accentColorLight = isMonthly ? '#C4B5FD' : '#00FF94';

  // Styles
  const styles = {
    document: {
      width: '210mm',
      minHeight: '297mm',
      padding: '15mm 20mm',
      background: 'white',
      position: 'relative',
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
      fontSize: '11px',
      lineHeight: '1.5',
      color: '#1a1a1a',
      boxSizing: 'border-box'
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: '30px',
      paddingBottom: '20px',
      borderBottom: '1px solid #e5e5e5'
    },
    logo: {
      width: '50px',
      height: '50px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    companyInfo: {
      textAlign: 'right'
    },
    companyName: {
      fontSize: '14px',
      fontWeight: '700',
      color: '#1a1a1a',
      marginBottom: '2px'
    },
    companyDetails: {
      fontSize: '10px',
      color: '#666',
      lineHeight: '1.6'
    },
    documentTitle: {
      fontSize: '28px',
      fontWeight: '700',
      color: '#1a1a1a',
      marginBottom: '10px',
      marginTop: '0'
    },
    serviceBadge: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      padding: '6px 12px',
      borderRadius: '100px',
      fontSize: '10px',
      fontWeight: '600',
      marginBottom: '30px',
      background: isMonthly ? '#F3E8FF' : '#ECFDF5',
      color: accentColor
    },
    infoSection: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '40px',
      marginBottom: '40px'
    },
    infoBlockTitle: {
      fontSize: '10px',
      fontWeight: '600',
      color: '#666',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      marginBottom: '12px',
      marginTop: '0'
    },
    infoRow: {
      display: 'flex',
      marginBottom: '6px'
    },
    infoLabel: {
      fontSize: '10px',
      fontWeight: '600',
      color: '#1a1a1a',
      minWidth: '100px'
    },
    infoValue: {
      fontSize: '10px',
      color: '#444'
    },
    clientName: {
      fontSize: '13px',
      fontWeight: '600',
      color: '#1a1a1a',
      marginBottom: '8px'
    },
    itemsSection: {
      marginBottom: '30px'
    },
    itemsHeader: {
      display: 'grid',
      gridTemplateColumns: '1fr 80px 100px 100px',
      gap: '15px',
      padding: '12px 0',
      borderBottom: '2px solid #1a1a1a',
      fontSize: '10px',
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: '0.5px'
    },
    itemsHeaderRight: {
      textAlign: 'right'
    },
    itemRow: {
      display: 'grid',
      gridTemplateColumns: '1fr 80px 100px 100px',
      gap: '15px',
      padding: '15px 0',
      borderBottom: '1px solid #e5e5e5',
      alignItems: 'start'
    },
    itemName: {
      fontWeight: '500',
      color: '#1a1a1a',
      marginBottom: '4px'
    },
    itemDescription: {
      fontSize: '10px',
      color: '#666',
      marginTop: '4px'
    },
    itemValue: {
      fontSize: '11px',
      color: '#444',
      textAlign: 'right'
    },
    totalsSection: {
      display: 'flex',
      justifyContent: 'flex-end',
      marginBottom: '40px'
    },
    totalsBox: {
      width: '280px'
    },
    totalRow: {
      display: 'flex',
      justifyContent: 'space-between',
      padding: '8px 0',
      fontSize: '11px'
    },
    totalRowSubtotal: {
      borderBottom: '1px solid #e5e5e5'
    },
    totalRowDiscount: {
      color: accentColor
    },
    totalRowGrand: {
      borderTop: '2px solid #1a1a1a',
      marginTop: '8px',
      paddingTop: '12px',
      fontSize: '14px',
      fontWeight: '700'
    },
    totalLabel: {
      color: '#666'
    },
    totalLabelGrand: {
      color: '#1a1a1a'
    },
    totalValue: {
      fontWeight: '600'
    },
    paymentSection: {
      background: isMonthly ? '#FAF5FF' : '#f8f8f8',
      borderRadius: '8px',
      padding: '20px',
      marginBottom: '40px'
    },
    paymentTitle: {
      fontSize: '11px',
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      marginBottom: '15px',
      color: '#1a1a1a'
    },
    paymentRow: {
      display: 'flex',
      justifyContent: 'space-between',
      padding: '8px 0',
      fontSize: '11px',
      borderBottom: '1px solid #e5e5e5'
    },
    paymentRowLast: {
      borderBottom: 'none'
    },
    paymentLabel: {
      color: '#666'
    },
    paymentValue: {
      fontWeight: '600',
      color: accentColor
    },
    monthlyHighlight: {
      background: isMonthly ? '#F3E8FF' : '#ECFDF5',
      borderRadius: '8px',
      padding: '20px',
      marginBottom: '30px',
      textAlign: 'center'
    },
    monthlyPrice: {
      fontSize: '32px',
      fontWeight: '900',
      color: accentColor,
      marginBottom: '5px'
    },
    monthlyLabel: {
      fontSize: '12px',
      color: '#666'
    },
    notesSection: {
      marginBottom: '40px'
    },
    notesTitle: {
      fontSize: '10px',
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      marginBottom: '10px',
      color: '#1a1a1a'
    },
    notesText: {
      fontSize: '10px',
      color: '#666',
      lineHeight: '1.7'
    },
    signatureSection: {
      display: 'flex',
      justifyContent: 'flex-end',
      marginTop: '60px'
    },
    signatureBox: {
      textAlign: 'center',
      width: '200px'
    },
    signatureLine: {
      borderTop: '1px solid #1a1a1a',
      paddingTop: '10px',
      marginTop: '50px'
    },
    signatureLabel: {
      fontSize: '10px',
      color: '#666'
    },
    signatureName: {
      fontSize: '11px',
      fontWeight: '600',
      color: '#1a1a1a'
    },
    scopeSection: {
      marginBottom: '30px'
    },
    scopeTitle: {
      fontSize: '12px',
      fontWeight: '700',
      color: '#1a1a1a',
      marginBottom: '15px'
    },
    scopeItem: {
      marginBottom: '15px'
    },
    scopeItemTitle: {
      fontSize: '11px',
      fontWeight: '600',
      color: '#1a1a1a',
      marginBottom: '8px',
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    },
    scopeItemNumber: {
      width: '24px',
      height: '24px',
      background: accentColor,
      borderRadius: '6px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      fontWeight: '700',
      fontSize: '11px'
    },
    scopeItemList: {
      paddingLeft: '32px',
      fontSize: '10px',
      color: '#666'
    },
    scopeItemListItem: {
      marginBottom: '4px',
      position: 'relative',
      paddingLeft: '12px'
    },
    overviewSection: {
      marginBottom: '30px',
      padding: '20px',
      background: '#f8f8f8',
      borderRadius: '8px',
      borderLeft: `4px solid ${accentColor}`
    },
    overviewTitle: {
      fontSize: '10px',
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      marginBottom: '10px',
      color: '#1a1a1a'
    },
    overviewText: {
      fontSize: '11px',
      color: '#444',
      lineHeight: '1.7'
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;900&display=swap');
        * { margin: 0; padding: 0; box-sizing: border-box; }
        html, body { background: white; }
        @page { size: A4; margin: 0; }
      `}</style>

      <div style={styles.document}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.logo}>
            <img src="/ninefold-icon.svg" alt="Ninefold" width="40" height="40" style={{ borderRadius: '8px' }} />
          </div>
          <div style={styles.companyInfo}>
            <div style={styles.companyName}>{company.name}</div>
            <div style={styles.companyDetails}>
              {company.address}<br />
              {company.website} {company.email} {company.phone}<br />
              <strong style={{ color: '#1a1a1a' }}>OIB</strong> {company.oib}
            </div>
          </div>
        </div>

        {/* Document Title */}
        <h1 style={styles.documentTitle}>
          {isMonthly ? L.titleMonthly : L.title} {quoteData.reference}
        </h1>

        {/* Service Type Badge */}
        <div style={styles.serviceBadge}>
          <span>{serviceInfo.icon}</span>
          <span>{isEn ? serviceInfo.name : serviceInfo.nameHr}</span>
          {isMonthly && <span style={{ marginLeft: '8px', padding: '2px 8px', background: accentColor, color: 'white', borderRadius: '4px' }}>{L.monthlyBadge}</span>}
        </div>

        {/* Info Section */}
        <div style={styles.infoSection}>
          <div>
            <h3 style={styles.infoBlockTitle}>{L.client}</h3>
            <div style={styles.clientName}>{quoteData.client_name}</div>
            {quoteData.quote_data?.clientAddress && (
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>{L.address}</span>
                <span style={styles.infoValue}>{quoteData.quote_data.clientAddress}</span>
              </div>
            )}
            {quoteData.quote_data?.clientOib && (
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>{L.taxId}</span>
                <span style={styles.infoValue}>{quoteData.quote_data.clientOib}</span>
              </div>
            )}
          </div>
          <div>
            <h3 style={styles.infoBlockTitle}>{L.issueDate}</h3>
            <div style={styles.infoRow}>
              <span style={styles.infoLabel}>{L.quoteDate}</span>
              <span style={styles.infoValue}>{formatDate(quoteData.created_at)}</span>
            </div>
            <div style={styles.infoRow}>
              <span style={styles.infoLabel}>{L.validUntil}</span>
              <span style={styles.infoValue}>{formatDate(new Date(new Date(quoteData.created_at).getTime() + 30 * 24 * 60 * 60 * 1000))}</span>
            </div>
            {isMonthly && (
              <div style={styles.infoRow}>
                <span style={styles.infoLabel}>{L.type}</span>
                <span style={styles.infoValue}>{L.monthlyService}</span>
              </div>
            )}
          </div>
        </div>

        {/* Project Overview/Summary */}
        {quoteData.project_overview && (
          <div style={styles.overviewSection}>
            <div style={styles.overviewTitle}>{L.overview}</div>
            <div style={styles.overviewText}>{quoteData.project_overview}</div>
          </div>
        )}

        {/* Monthly Quote - Prominent Price Display */}
        {isMonthly && (
          <div style={styles.monthlyHighlight}>
            <div style={styles.monthlyPrice}>{formatCurrency(monthlyPrice)}</div>
            <div style={styles.monthlyLabel}>{L.perMonth}</div>
          </div>
        )}

        {/* Scope Section - for monthly quotes, show "What's Included" */}
        {quoteData.scope && quoteData.scope.length > 0 && (
          <div style={styles.scopeSection}>
            <div style={styles.scopeTitle}>{isMonthly ? L.included : L.scope}</div>
            {quoteData.scope.map((section, index) => (
              <div key={index} style={styles.scopeItem}>
                <div style={styles.scopeItemTitle}>
                  <div style={styles.scopeItemNumber}>{section.number}</div>
                  <span>{section.title}</span>
                </div>
                <div style={styles.scopeItemList}>
                  {section.items.map((item, itemIndex) => (
                    <div key={itemIndex} style={styles.scopeItemListItem}>
                      <span style={{ position: 'absolute', left: 0, color: accentColor }}>→</span>
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Items Table - Only for project quotes */}
        {!isMonthly && items.length > 0 && (
          <div style={styles.itemsSection}>
            <div style={styles.itemsHeader}>
              <span>{L.itemHeader}</span>
              <span style={styles.itemsHeaderRight}>{L.qty}</span>
              <span style={styles.itemsHeaderRight}>{L.price}</span>
              <span style={styles.itemsHeaderRight}>{L.total}</span>
            </div>
            {items.map((item, index) => (
              <div key={index} style={styles.itemRow}>
                <div>
                  <div style={styles.itemName}>{index + 1}. {item.name}</div>
                  {item.description && (
                    <div style={styles.itemDescription}>{item.description}</div>
                  )}
                </div>
                <span style={styles.itemValue}>{L.unit}</span>
                <span style={styles.itemValue}>{formatCurrency(item.price)}</span>
                <span style={styles.itemValue}>{formatCurrency(item.price)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Totals - Only for project quotes */}
        {!isMonthly && (
          <div style={styles.totalsSection}>
            <div style={styles.totalsBox}>
              <div style={{ ...styles.totalRow, ...styles.totalRowSubtotal }}>
                <span style={styles.totalLabel}>{L.subtotal}</span>
                <span style={styles.totalValue}>{formatCurrency(subtotal)}</span>
              </div>
              {discountRate > 0 && (
                <div style={{ ...styles.totalRow, ...styles.totalRowDiscount }}>
                  <span>{L.discount} ({(discountRate * 100).toFixed(0)}%)</span>
                  <span style={styles.totalValue}>-{formatCurrency(discountAmount)}</span>
                </div>
              )}
              <div style={{ ...styles.totalRow, ...styles.totalRowGrand }}>
                <span style={styles.totalLabelGrand}>{L.totalDue}</span>
                <span style={styles.totalValue}>{formatCurrency(total)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Payment Terms */}
        <div style={styles.paymentSection}>
          <div style={styles.paymentTitle}>{isMonthly ? L.billing : L.paymentTerms}</div>
          {isMonthly ? (
            <>
              <div style={styles.paymentRow}>
                <span style={styles.paymentLabel}>{L.firstMonth}</span>
                <span style={styles.paymentValue}>{formatCurrency(monthlyPrice)}</span>
              </div>
              <div style={{ ...styles.paymentRow, ...styles.paymentRowLast }}>
                <span style={styles.paymentLabel}>{L.nextMonths}</span>
                <span style={styles.paymentValue}>{formatCurrency(monthlyPrice)}</span>
              </div>
            </>
          ) : (
            <>
              <div style={styles.paymentRow}>
                <span style={styles.paymentLabel}>{(depositRate * 100).toFixed(0)}% {L.deposit}</span>
                <span style={styles.paymentValue}>{formatCurrency(total * depositRate)}</span>
              </div>
              <div style={{ ...styles.paymentRow, ...styles.paymentRowLast }}>
                <span style={styles.paymentLabel}>{(100 - depositRate * 100).toFixed(0)}% {L.onCompletion}</span>
                <span style={styles.paymentValue}>{formatCurrency(total * (1 - depositRate))}</span>
              </div>
              {quoteData.quote_data?.fullPayment?.checkoutUrl && (
                <div style={{ ...styles.paymentRow, ...styles.paymentRowLast, borderTop: '1px dashed #d5d5d5' }}>
                  <span style={styles.paymentLabel}>
                    {isEn
                      ? `Or pay in full upfront (${Math.round((quoteData.quote_data.fullPayment.discountRate || 0.15) * 100)}% discount)`
                      : `Ili cijeli iznos unaprijed (${Math.round((quoteData.quote_data.fullPayment.discountRate || 0.15) * 100)}% popusta)`}
                  </span>
                  <span style={styles.paymentValue}>{formatCurrency(quoteData.quote_data.fullPayment.amount)}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Notes */}
        <div style={styles.notesSection}>
          <div style={styles.notesTitle}>{L.note}</div>
          <div style={styles.notesText}>
            {isMonthly ? L.monthlyNote : L.projectNote}
          </div>
        </div>

        {/* Signature */}
        <div style={styles.signatureSection}>
          <div style={styles.signatureBox}>
            <div style={styles.signatureLine}>
              <div style={styles.signatureLabel}>{L.owner}</div>
              <div style={styles.signatureName}>{company.signatory}</div>
            </div>
          </div>
        </div>

      </div>
    </>
  );
}
