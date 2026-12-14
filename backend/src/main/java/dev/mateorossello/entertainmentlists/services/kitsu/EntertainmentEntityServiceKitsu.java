package dev.mateorossello.entertainmentlists.services.kitsu;

import dev.mateorossello.entertainmentlists.dtos.PaginatedResponse;
import dev.mateorossello.entertainmentlists.services.EntertainmentEntityService;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class EntertainmentEntityServiceKitsu implements EntertainmentEntityService {
    // Example of a specific service for Kitsu entities
    // Supports types: anime, manga

    private static final String PROVIDER_NAME = "KITSU";
    private static final Set<String> SUPPORTED_TYPES = Set.of("anime", "manga");
    private static final String BASE_URL = "https://kitsu.io/api/edge/";
    private static final int LIMIT = 10;
    private final WebClient webClient;
    private final ObjectMapper objectMapper;

    public EntertainmentEntityServiceKitsu(WebClient.Builder webClientBuilder, ObjectMapper objectMapper) {
        this.webClient = webClientBuilder.clone()
            .baseUrl(BASE_URL)
            .defaultHeader("Accept", "application/vnd.api+json")
            .build();
        this.objectMapper = objectMapper;
    }

    @Override
    public String getProviderName() {
        return PROVIDER_NAME;
    }

    @Override
    public Set<String> getSupportedTypes() {
        return SUPPORTED_TYPES;
    }

    @Override
    public Mono<Map<String, Object>> getEntityById(Long id, Map<String, String> parameters) {
        String type = parameters.get("type");
        validateType(type);

        return webClient.get()
            .uri(uriBuilder -> uriBuilder.pathSegment(type, String.valueOf(id)).build())
            .retrieve()
            .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {});
    }

    @Override
    public Mono<PaginatedResponse> getAllEntities(Map<String, String> parameters) {
        String type = parameters.get("type");
        validateType(type);

        int page = extractPage(parameters, 0);
        int offset = extractOffset(page, LIMIT);

        return webClient.get()
            .uri(uriBuilder -> {
                uriBuilder.pathSegment(type)
                    .queryParam("page[limit]", LIMIT)
                    .queryParam("page[offset]", offset);
                
                if (parameters.containsKey("sort")) {
                    uriBuilder.queryParam("sort", parameters.get("sort"));
                }
                
                return uriBuilder.build();
            })
            .retrieve()
            .bodyToMono(JsonNode.class)
            .map(this::createPaginatedResponse);
    }

    @Override
    public Mono<PaginatedResponse> searchEntities(Map<String, String> parameters) {
        String type = parameters.get("type");
        validateType(type);

        String query = parameters.get("query");
        if (query == null || query.isBlank()) {
            return Mono.error(new IllegalArgumentException("Query parameter is required"));
        }

        // Kitsu API bug (Temporary fix)
        // Search pagination is apparently broken after testing it
        // This search by parameters implementation will only return the first page

        return webClient.get()
            .uri(uriBuilder -> {
                uriBuilder.pathSegment(type)
                    .queryParam("page[limit]", 20)
                    .queryParam("page[offset]", 0)
                    .queryParam("filter[text]", query);

                if (parameters.containsKey("sort")) {
                    uriBuilder.queryParam("sort", parameters.get("sort"));
                }
                
                return uriBuilder.build();
            })
            .retrieve()
            .bodyToMono(JsonNode.class)
            .map(node -> {
                PaginatedResponse response = createPaginatedResponse(node);
                // Force hasNext to false and disable Next button in frontend
                return new PaginatedResponse(response.data(), false);
            });
    }

    private int extractPage(Map<String, String> parameters, int defaultPage) {
        int page = parameters.get("page") != null ? Integer.parseInt(parameters.get("page")) : defaultPage;
        return Math.max(0, page);
    }

    private int extractOffset(int page, int limit) {
        return page * limit;
    }

    private PaginatedResponse createPaginatedResponse(JsonNode jsonNode) {
        List<Map<String, Object>> data = new ArrayList<>();
        
        if (jsonNode.has("data") && jsonNode.get("data").isArray()) {
            for (JsonNode node : jsonNode.get("data")) {
                data.add(objectMapper.convertValue(node, new TypeReference<Map<String, Object>>() {}));
            }
        }
        
        boolean hasNext = (jsonNode.has("links") && jsonNode.get("links").has("next"));
        
        return new PaginatedResponse(data, hasNext);
    }
}
