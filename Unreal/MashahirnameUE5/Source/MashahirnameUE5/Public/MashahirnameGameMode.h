#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "MashahirnameGameMode.generated.h"

UCLASS()
class MASHAHIRNAMEUE5_API AMashahirnameGameMode : public AGameModeBase
{
    GENERATED_BODY()

public:
    AMashahirnameGameMode();
    virtual void BeginPlay() override;
};