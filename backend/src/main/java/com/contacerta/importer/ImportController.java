package com.contacerta.importer;

import com.contacerta.auth.AuthUser;
import com.contacerta.importer.ImportDtos.ConfirmRequest;
import com.contacerta.importer.ImportDtos.ImportResult;
import com.contacerta.importer.ImportDtos.PreviewResponse;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/imports")
public class ImportController {

    private final ImportService importService;

    public ImportController(ImportService importService) {
        this.importService = importService;
    }

    @PostMapping(value = "/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PreviewResponse preview(@AuthenticationPrincipal AuthUser user, @RequestPart("file") MultipartFile file) {
        return importService.preview(user.id(), file);
    }

    @PostMapping("/confirm")
    public ImportResult confirm(@AuthenticationPrincipal AuthUser user, @Valid @RequestBody ConfirmRequest request) {
        return importService.confirm(user.id(), request);
    }
}
