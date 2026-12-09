package it.echoeswar.management.pack.service;

import it.echoeswar.management.pack.entity.GamePackage;
import it.echoeswar.management.pack.entity.PackageVersion;
import it.echoeswar.management.pack.payload.response.GamePackageResponse;
import it.echoeswar.management.pack.repository.GamePackageRepository;
import it.echoeswar.management.pack.repository.PackageVersionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GamePackageServiceTest {

    @Mock
    private GamePackageRepository gamePackageRepository;

    @Mock
    private PackageVersionRepository packageVersionRepository;

    private GamePackageService gamePackageService;

    @BeforeEach
    void setUp() {
        gamePackageService = new GamePackageService(gamePackageRepository, packageVersionRepository);
    }

    @Test
    void getAllAvailablePackagesMapsPackageVersionsToResponses() {
        GamePackage first = GamePackage.builder()
                .id(1L)
                .code("PACK_001")
                .nameIt("Pacchetto base")
                .nameEn("Basic pack")
                .descriptionIt("Descrizione italiana")
                .descriptionEn("English description")
                .active(true)
                .build();
        GamePackage second = GamePackage.builder()
                .id(2L)
                .code("PACK_002")
                .nameIt("Pacchetto raro")
                .nameEn("Rare pack")
                .active(true)
                .build();
        PackageVersion firstVersion = PackageVersion.builder()
                .id(10L)
                .gamePackage(first)
                .priceCredits(100L)
                .build();
        PackageVersion secondVersion = PackageVersion.builder()
                .id(20L)
                .gamePackage(second)
                .priceCredits(250L)
                .build();
        when(packageVersionRepository.findAllByActiveTrueOrderByIdAsc())
                .thenReturn(List.of(firstVersion, secondVersion));

        List<GamePackageResponse> response = gamePackageService.getAllAvailablePackages();

        verify(packageVersionRepository).findAllByActiveTrueOrderByIdAsc();
        assertEquals(2, response.size());
        assertEquals(1L, response.get(0).id());
        assertEquals("PACK_001", response.get(0).code());
        assertEquals("Pacchetto base", response.get(0).nameIt());
        assertEquals("Basic pack", response.get(0).nameEn());
        assertEquals("Descrizione italiana", response.get(0).descriptionIt());
        assertEquals("English description", response.get(0).descriptionEn());
        assertEquals(100L, response.get(0).price());
        assertEquals(2L, response.get(1).id());
        assertEquals("PACK_002", response.get(1).code());
        assertEquals(250L, response.get(1).price());
    }

    @Test
    void getAllAvailablePackagesReturnsEmptyListWhenNoPackageIsAvailable() {
        when(packageVersionRepository.findAllByActiveTrueOrderByIdAsc())
                .thenReturn(List.of());

        List<GamePackageResponse> response = gamePackageService.getAllAvailablePackages();

        assertTrue(response.isEmpty());
        verify(packageVersionRepository).findAllByActiveTrueOrderByIdAsc();
    }
}
