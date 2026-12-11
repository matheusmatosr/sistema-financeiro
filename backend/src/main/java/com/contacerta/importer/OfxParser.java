package com.contacerta.importer;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.Charset;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parser de extratos OFX 1.x (SGML, tags sem fechamento) e 2.x (XML).
 * Lê apenas os blocos STMTTRN, que é o que interessa para a importação.
 */
@Component
public class OfxParser {

    private static final Pattern TAG = Pattern.compile("<(/?)([A-Za-z0-9.]+)[^>]*>");
    private static final Pattern XML_ENCODING = Pattern.compile("ENCODING\\s*=\\s*[\"']([A-Z0-9_.:\\-]+)[\"']");
    private static final Pattern SGML_CHARSET = Pattern.compile("CHARSET\\s*:\\s*([A-Z0-9_.\\-]+)");
    private static final Pattern SGML_ENCODING = Pattern.compile("ENCODING\\s*:\\s*([A-Z0-9_.\\-]+)");
    private static final Pattern WHITESPACE = Pattern.compile("\\s+");
    private static final Charset WINDOWS_1252 = Charset.forName("windows-1252");
    private static final int HEADER_SCAN_BYTES = 2048;
    private static final int MAX_DESCRIPTION = 255;

    public List<OfxTransaction> parse(byte[] content) {
        if (content == null || content.length == 0) {
            throw new OfxParseException("O arquivo está vazio.");
        }
        String text = decode(content, detectCharset(content));
        if (!text.isEmpty() && text.charAt(0) == '\uFEFF') {
            text = text.substring(1);
        }
        return readTransactions(text);
    }

    Charset detectCharset(byte[] content) {
        if (content.length >= 3 && (content[0] & 0xFF) == 0xEF && (content[1] & 0xFF) == 0xBB && (content[2] & 0xFF) == 0xBF) {
            return StandardCharsets.UTF_8;
        }
        String header = new String(content, 0, Math.min(content.length, HEADER_SCAN_BYTES), StandardCharsets.ISO_8859_1)
                .toUpperCase(Locale.ROOT);

        Matcher xml = XML_ENCODING.matcher(header);
        if (xml.find()) {
            return charsetByName(xml.group(1));
        }
        Matcher charset = SGML_CHARSET.matcher(header);
        if (charset.find()) {
            String value = charset.group(1);
            if (value.contains("1252")) {
                return WINDOWS_1252;
            }
            if (value.contains("8859-1") || value.equals("LATIN1") || value.equals("8859")) {
                return StandardCharsets.ISO_8859_1;
            }
            if (!value.equals("NONE")) {
                return charsetByName(value);
            }
        }
        Matcher encoding = SGML_ENCODING.matcher(header);
        if (encoding.find() && encoding.group(1).replace("-", "").equals("UTF8")) {
            return StandardCharsets.UTF_8;
        }
        return StandardCharsets.UTF_8;
    }

    private Charset charsetByName(String name) {
        try {
            return Charset.forName(name);
        } catch (IllegalArgumentException e) {
            return StandardCharsets.UTF_8;
        }
    }

    /** Decodifica no charset declarado; UTF-8 inválido cai para windows-1252 (comum em bancos brasileiros). */
    private String decode(byte[] content, Charset charset) {
        if (!charset.equals(StandardCharsets.UTF_8)) {
            return new String(content, charset);
        }
        try {
            return StandardCharsets.UTF_8.newDecoder()
                    .onMalformedInput(CodingErrorAction.REPORT)
                    .onUnmappableCharacter(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(content))
                    .toString();
        } catch (CharacterCodingException e) {
            return new String(content, WINDOWS_1252);
        }
    }

    private List<OfxTransaction> readTransactions(String text) {
        List<OfxTransaction> result = new ArrayList<>();
        Matcher matcher = TAG.matcher(text);
        Map<String, String> current = null;
        boolean foundOfx = false;

        while (matcher.find()) {
            boolean closing = !matcher.group(1).isEmpty();
            String name = matcher.group(2).toUpperCase(Locale.ROOT);

            if (name.equals("OFX")) {
                foundOfx = true;
                continue;
            }
            if (name.equals("STMTTRN")) {
                flush(current, result);
                current = closing ? null : new HashMap<>();
                continue;
            }
            if (current == null) {
                continue;
            }
            if (closing) {
                if (name.equals("BANKTRANLIST")) {
                    flush(current, result);
                    current = null;
                }
                continue;
            }
            int next = text.indexOf('<', matcher.end());
            String value = text.substring(matcher.end(), next < 0 ? text.length() : next).trim();
            if (!value.isEmpty()) {
                current.putIfAbsent(name, decodeEntities(value));
            }
        }
        flush(current, result);

        if (!foundOfx) {
            throw new OfxParseException("O arquivo não parece ser um extrato OFX válido.");
        }
        return result;
    }

    private void flush(Map<String, String> fields, List<OfxTransaction> result) {
        if (fields == null || fields.isEmpty()) {
            return;
        }
        LocalDate date = parseDate(fields.get("DTPOSTED"));
        BigDecimal amount = parseAmount(fields.get("TRNAMT"));
        if (amount.signum() == 0) {
            return;
        }
        String description = firstNonBlank(fields.get("MEMO"), fields.get("NAME"), fields.get("TRNTYPE"), "Sem descrição");
        result.add(new OfxTransaction(fields.get("TRNTYPE"), date, amount, blankToNull(fields.get("FITID")),
                cleanDescription(description)));
    }

    static LocalDate parseDate(String value) {
        if (value == null || value.length() < 8) {
            throw new OfxParseException("Transação com data (DTPOSTED) ausente ou inválida.");
        }
        try {
            return LocalDate.of(Integer.parseInt(value.substring(0, 4)),
                    Integer.parseInt(value.substring(4, 6)),
                    Integer.parseInt(value.substring(6, 8)));
        } catch (NumberFormatException | DateTimeException e) {
            throw new OfxParseException("Data inválida no extrato: " + value);
        }
    }

    static BigDecimal parseAmount(String value) {
        if (value == null || value.isBlank()) {
            throw new OfxParseException("Transação com valor (TRNAMT) ausente.");
        }
        String number = value.trim().replace(" ", "").replace("+", "");
        int comma = number.lastIndexOf(',');
        int dot = number.lastIndexOf('.');
        if (comma >= 0 && dot >= 0) {
            number = comma > dot ? number.replace(".", "").replace(',', '.') : number.replace(",", "");
        } else if (comma >= 0) {
            number = number.replace(',', '.');
        }
        try {
            return new BigDecimal(number).setScale(2, RoundingMode.HALF_EVEN);
        } catch (NumberFormatException e) {
            throw new OfxParseException("Valor inválido no extrato: " + value);
        }
    }

    private static String decodeEntities(String value) {
        return value.replace("&lt;", "<")
                .replace("&gt;", ">")
                .replace("&quot;", "\"")
                .replace("&apos;", "'")
                .replace("&nbsp;", " ")
                .replace("&amp;", "&");
    }

    private static String cleanDescription(String value) {
        String clean = WHITESPACE.matcher(value).replaceAll(" ").trim();
        return clean.length() > MAX_DESCRIPTION ? clean.substring(0, MAX_DESCRIPTION) : clean;
    }

    private static String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return "";
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
