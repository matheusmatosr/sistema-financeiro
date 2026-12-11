package com.contacerta.importer;

import com.contacerta.common.ApiException;
import org.springframework.http.HttpStatus;

public class OfxParseException extends ApiException {

    public OfxParseException(String message) {
        super(HttpStatus.BAD_REQUEST, message);
    }
}
