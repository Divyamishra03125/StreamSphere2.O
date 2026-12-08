package com.streamsphere.catalogue.service;

import com.streamsphere.catalogue.repository.ContentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@Order(2)
@RequiredArgsConstructor
public class CatalogueSeederRunner implements CommandLineRunner {

    private final ContentRepository contentRepository;
    private final CatalogueImportService importService;

    @Value("${app.catalogue.seed-on-empty:true}")
    private boolean seedOnEmpty;

    @Override
    public void run(String... args) {
        if (!seedOnEmpty) {
            return;
        }
        long existingCount = contentRepository.count();
        if (existingCount > 0) {
            log.info("Catalogue already populated with {} titles; skipping initial seed.", existingCount);
            return;
        }
        log.info("Empty catalogue detected; importing verified bundled catalogue into database...");
        importService.importBundledCatalogue();
    }
}
