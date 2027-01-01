#include "MashahirnameGameMode.h"
#include "MashahirnameCharacter.h"
#include "MashahirnameCityBlockout.h"
#include "Engine/World.h"

AMashahirnameGameMode::AMashahirnameGameMode()
{
    DefaultPawnClass = AMashahirnameCharacter::StaticClass();
}

void AMashahirnameGameMode::BeginPlay()
{
    Super::BeginPlay();

    if (GetWorld())
    {
        GetWorld()->SpawnActor<AMashahirnameCityBlockout>(
            AMashahirnameCityBlockout::StaticClass(),
            FVector::ZeroVector, FRotator::ZeroRotator);
    }
}