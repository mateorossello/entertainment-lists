package dev.mateorossello.entertainmentlists.services;

import dev.mateorossello.entertainmentlists.dtos.EntertainmentListInput;
import dev.mateorossello.entertainmentlists.dtos.EntertainmentListOutput;
import dev.mateorossello.entertainmentlists.dtos.EntertainmentListOutputDetailed;
import dev.mateorossello.entertainmentlists.exceptions.ResourceNotFoundException;
import dev.mateorossello.entertainmentlists.models.EntertainmentList;
import dev.mateorossello.entertainmentlists.models.User;
import dev.mateorossello.entertainmentlists.repositories.EntertainmentListRepository;
import dev.mateorossello.entertainmentlists.repositories.UserRepository;
import dev.mateorossello.entertainmentlists.services.registry.EntertainmentEntityServiceRegistry;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Slf4j
@Service
public class EntertainmentListService {
    private static final int MAX_EXTERNAL_CONCURRENCY = 5;

    private final EntertainmentListRepository entertainmentListRepository;
    private final UserRepository userRepository;
    private final EntertainmentEntityServiceRegistry entityServiceRegistry;

    public EntertainmentListService(
        EntertainmentListRepository entertainmentListRepository,
        UserRepository userRepository,
        EntertainmentEntityServiceRegistry entityServiceRegistry
    ) {
        this.entertainmentListRepository = entertainmentListRepository;
        this.userRepository = userRepository;
        this.entityServiceRegistry = entityServiceRegistry;
    }

    @Transactional(readOnly = true)
    public List<EntertainmentListOutput> getAllListsForUser(String username) {
        List<EntertainmentList> lists = entertainmentListRepository.findByUserUsername(username);
        return lists.stream().map(this::mapToOutput).collect(Collectors.toList());
    }

    public EntertainmentListOutputDetailed getListById(Long id, String username) {
        EntertainmentList list = entertainmentListRepository
            .findWithEntitiesByIdAndUserUsername(id, username)
            .orElseThrow(() -> new ResourceNotFoundException("Entertainment list not found for ID " + id));
        
        List<Long> entityIds = list.getEntertainmentEntityIds() == null
            ? List.of()
            : List.copyOf(list.getEntertainmentEntityIds());

        if (entityIds.isEmpty()) {
            return new EntertainmentListOutputDetailed(
                list.getId(),
                list.getProvider(),
                list.getType(),
                list.getName(),
                new ArrayList<>()
            );
        }

        String provider = list.getProvider();
        String type = list.getType();
        EntertainmentEntityService providerService = entityServiceRegistry.getService(provider);

        List<Map<String, Object>> entities = Flux.fromIterable(entityIds)
            .flatMapSequential(
                entityId -> fetchEntityWithFallback(providerService, provider, type, entityId),
                MAX_EXTERNAL_CONCURRENCY
            )
            .collectList()
            .block();

        return new EntertainmentListOutputDetailed(
            list.getId(),
            provider,
            type,
            list.getName(),
            entities != null ? entities : new ArrayList<>()
        );
    }

    private Mono<Map<String, Object>> fetchEntityWithFallback(
        EntertainmentEntityService providerService,
        String provider,
        String type,
        Long entityId
    ) {
        return providerService.getEntityById(entityId, Map.of("type", type))
            .onErrorResume(error -> {
                log.warn("Failed to hydrate entity {} ({}/{}) from provider: {}", entityId, provider, type, error.getMessage());
                return Mono.just(Map.of(
                    "id", entityId,
                    "_unavailable", true
                ));
            });
    }

    @Transactional
    public EntertainmentList createList(EntertainmentListInput input, String username) {
        User user = userRepository.findByUsername(username).orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));

        EntertainmentEntityService providerService = entityServiceRegistry.getService(input.provider());
        providerService.validateType(input.type());
                
        EntertainmentList newList = new EntertainmentList();
        newList.setName(input.name());
        newList.setEntertainmentEntityIds(
            input.entertainmentEntityIds() != null
                ? new LinkedHashSet<>(input.entertainmentEntityIds())
                : new LinkedHashSet<>()
        );
        newList.setProvider(providerService.getProviderName());
        newList.setType(input.type());
        newList.setUser(user);
        
        return entertainmentListRepository.save(newList);
    }

    @Transactional
    public EntertainmentList updateList(Long id, EntertainmentListInput input, String username) {
        EntertainmentList list = findByIdAndUsernameOrThrow(id, username);

        EntertainmentEntityService providerService = entityServiceRegistry.getService(input.provider());
        providerService.validateType(input.type());
        
        if (!list.getProvider().equals(providerService.getProviderName())) {
            throw new IllegalArgumentException("Entertainment list provider does not match");
        }

        if (!list.getType().equals(input.type())) {
            throw new IllegalArgumentException("Entertainment list type does not match");
        }

        list.setName(input.name());
        if (input.entertainmentEntityIds() != null) {
            list.setEntertainmentEntityIds(new LinkedHashSet<>(input.entertainmentEntityIds()));
        }

        return entertainmentListRepository.save(list);
    }

    @Transactional
    public void deleteList(Long id, String username) {
        EntertainmentList list = findByIdAndUsernameOrThrow(id, username);
        entertainmentListRepository.delete(list);
    }

    @Transactional
    public void addEntityToList(Long listId, Long entityId, String username) {
        EntertainmentList list = findByIdAndUsernameOrThrow(listId, username);
        
        Set<Long> entityIds = list.getEntertainmentEntityIds();
        if (entityIds == null) {
            entityIds = new LinkedHashSet<>();
            list.setEntertainmentEntityIds(entityIds);
        }

        if (entityIds.add(entityId)) {
            entertainmentListRepository.save(list);
        }
    }

    @Transactional
    public void removeEntityFromList(Long listId, Long entityId, String username) {
        EntertainmentList list = findByIdAndUsernameOrThrow(listId, username);
        
        Set<Long> entityIds = list.getEntertainmentEntityIds();
        if (entityIds != null && entityIds.remove(entityId)) {
            entertainmentListRepository.save(list);
        }
    }

    private EntertainmentList findByIdAndUsernameOrThrow(Long id, String username) {
        return entertainmentListRepository.findByIdAndUserUsername(id, username).orElseThrow(() -> new ResourceNotFoundException("Entertainment list not found for ID " + id));
    }

    private EntertainmentListOutput mapToOutput(EntertainmentList list) {
        return new EntertainmentListOutput(list.getId(), list.getName(), list.getProvider(), list.getType());
    }
}
