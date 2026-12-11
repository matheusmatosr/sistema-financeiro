package com.contacerta.importer;

import com.contacerta.common.TransactionType;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class OfxParserTest {

    private final OfxParser parser = new OfxParser();

    @Test
    void parsesSgmlOfx1WithUnclosedTags() throws IOException {
        List<OfxTransaction> transactions = parser.parse(read("extrato-sgml.ofx"));

        assertThat(transactions).hasSize(4);

        OfxTransaction bakery = transactions.get(0);
        assertThat(bakery.date()).isEqualTo(LocalDate.of(2026, 12, 1));
        assertThat(bakery.amount()).isEqualByComparingTo("-45.90");
        assertThat(bakery.type()).isEqualTo(TransactionType.EXPENSE);
        assertThat(bakery.fitId()).isEqualTo("202612010001");
        assertThat(bakery.description()).isEqualTo("PADARIA SÃO JOÃO 01/12");

        OfxTransaction salary = transactions.get(1);
        assertThat(salary.type()).isEqualTo(TransactionType.INCOME);
        assertThat(salary.absoluteAmount()).isEqualByComparingTo("5000.00");
        assertThat(salary.description()).isEqualTo("SALARIO EMPRESA XYZ");
        assertThat(salary.date()).isEqualTo(LocalDate.of(2026, 12, 5));

        OfxTransaction netflix = transactions.get(2);
        assertThat(netflix.amount()).isEqualByComparingTo("-129.90");
        assertThat(netflix.date()).isEqualTo(LocalDate.of(2026, 12, 10));

        OfxTransaction uber = transactions.get(3);
        assertThat(uber.fitId()).isNull();
        assertThat(uber.description()).isEqualTo("UBER *TRIP 4412");
    }

    @Test
    void parsesXmlOfx2() throws IOException {
        List<OfxTransaction> transactions = parser.parse(read("extrato-xml.ofx"));

        assertThat(transactions).hasSize(3);
        assertThat(transactions.get(0).description()).isEqualTo("Farmácia Drogasil");
        assertThat(transactions.get(0).amount()).isEqualByComparingTo("-89.70");
        assertThat(transactions.get(0).date()).isEqualTo(LocalDate.of(2026, 12, 2));
        assertThat(transactions.get(1).description()).isEqualTo("M&M LANCHES");
        assertThat(transactions.get(1).fitId()).isEqualTo("a1b2c3d4-0002");

        OfxTransaction freelance = transactions.get(2);
        assertThat(freelance.type()).isEqualTo(TransactionType.INCOME);
        assertThat(freelance.description()).isEqualTo("Freelance site cliente");
        assertThat(freelance.date()).isEqualTo(LocalDate.of(2026, 12, 15));
    }

    @Test
    void parsesIso88591EncodedFile() throws IOException {
        byte[] content = read("extrato-iso-8859-1.ofx");
        assertThat(parser.detectCharset(content)).isEqualTo(StandardCharsets.ISO_8859_1);

        List<OfxTransaction> transactions = parser.parse(content);

        assertThat(transactions).hasSize(3);
        assertThat(transactions.get(0).description()).isEqualTo("AÇOUGUE BOI GORDO");
        assertThat(transactions.get(0).date()).isEqualTo(LocalDate.of(2026, 11, 3));
        assertThat(transactions.get(1).description()).isEqualTo("PÃO DE AÇÚCAR LOJA 123456");
        assertThat(transactions.get(1).amount()).isEqualByComparingTo("-1234.56");
        assertThat(transactions.get(2).description()).isEqualTo("REEMBOLSO CONVÊNIO");
        assertThat(transactions.get(2).amount()).isEqualByComparingTo("350.00");
        assertThat(transactions.get(2).type()).isEqualTo(TransactionType.INCOME);
    }

    @Test
    void detectsWindows1252Charset() {
        String ofx = """
                OFXHEADER:100
                DATA:OFXSGML
                ENCODING:USASCII
                CHARSET:1252

                <OFX><BANKTRANLIST>
                <STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261201<TRNAMT>-10.00<MEMO>CAFÉ “ESPECIAL”</STMTTRN>
                </BANKTRANLIST></OFX>
                """;
        byte[] content = ofx.getBytes(Charset.forName("windows-1252"));

        assertThat(parser.detectCharset(content)).isEqualTo(Charset.forName("windows-1252"));
        assertThat(parser.parse(content).get(0).description()).isEqualTo("CAFÉ “ESPECIAL”");
    }

    @Test
    void defaultsToUtf8WithoutCharsetHeader() {
        String ofx = "<OFX><STMTTRN><DTPOSTED>20261201<TRNAMT>-10.00<MEMO>Pão</STMTTRN></OFX>";
        byte[] content = ofx.getBytes(StandardCharsets.UTF_8);

        assertThat(parser.detectCharset(content)).isEqualTo(StandardCharsets.UTF_8);
        assertThat(parser.parse(content).get(0).description()).isEqualTo("Pão");
    }

    @Test
    void ignoresZeroAmountTransactions() {
        String ofx = "<OFX><STMTTRN><DTPOSTED>20261201<TRNAMT>0.00<MEMO>TARIFA ISENTA</STMTTRN></OFX>";
        assertThat(parser.parse(ofx.getBytes(StandardCharsets.UTF_8))).isEmpty();
    }

    @Test
    void rejectsNonOfxContent() {
        byte[] content = "data,descricao,valor\n2026-12-01,teste,10".getBytes(StandardCharsets.UTF_8);
        assertThatThrownBy(() -> parser.parse(content))
                .isInstanceOf(OfxParseException.class)
                .hasMessageContaining("OFX");
    }

    @Test
    void rejectsInvalidDate() {
        byte[] content = "<OFX><STMTTRN><DTPOSTED>2026<TRNAMT>-1.00</STMTTRN></OFX>".getBytes(StandardCharsets.UTF_8);
        assertThatThrownBy(() -> parser.parse(content)).isInstanceOf(OfxParseException.class);
    }

    @Test
    void parsesAmountFormats() {
        assertThat(OfxParser.parseAmount("-1.234,56")).isEqualByComparingTo(new BigDecimal("-1234.56"));
        assertThat(OfxParser.parseAmount("1,234.56")).isEqualByComparingTo(new BigDecimal("1234.56"));
        assertThat(OfxParser.parseAmount("+10")).isEqualByComparingTo(new BigDecimal("10.00"));
        assertThat(OfxParser.parseAmount("-0,5")).isEqualByComparingTo(new BigDecimal("-0.50"));
    }

    private byte[] read(String name) throws IOException {
        try (InputStream in = getClass().getResourceAsStream("/ofx/" + name)) {
            assertThat(in).as("arquivo de teste %s", name).isNotNull();
            return in.readAllBytes();
        }
    }
}
